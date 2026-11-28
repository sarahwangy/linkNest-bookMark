export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getBedrockClient, getBedrockModelId } from "@/lib/bedrock";
import { auth } from "@/lib/auth";
import { requireToken } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { generateEmbedding } from "@/lib/openai";
import { logAiCall } from "@/lib/ai-logger";
import { routeChatModel, STRONG_CHAT_MODEL } from "@/lib/model-router";

interface BookmarkResult {
  id: string;
  url: string;
  title: string | null;
  folder: string | null;
  aiCategory: string | null;
  similarity?: number;
}

export async function POST(req: NextRequest) {
  // Auth: session or bearer token
  let userId: string | null = null;

  const session = await auth();
  if (session?.user?.id) {
    userId = session.user.id;
  } else {
    userId = await requireToken(req.headers.get("authorization"));
  }

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { message, conversationId } = body as {
    message: string;
    conversationId?: string;
  };

  if (!message || typeof message !== "string" || message.trim().length === 0) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 });
  }

  // Semantic search via pgvector, fallback to keyword search
  let bookmarks: BookmarkResult[] = [];

  // Try vector search first, fallback to keyword if no results or error
  const keywordSearch = async () => {
    const term = "%" + message.slice(0, 100) + "%";
    return db.$queryRaw<BookmarkResult[]>`
      SELECT id, url, title, folder, "aiCategory"
      FROM "Bookmark"
      WHERE "userId" = ${userId}
        AND "deletedAt" IS NULL
        AND (
          title ILIKE ${term}
          OR url ILIKE ${term}
          OR folder ILIKE ${term}
          OR EXISTS (
            SELECT 1 FROM unnest("aiTags") tag WHERE tag ILIKE ${term}
          )
        )
      LIMIT 8
    `;
  };

  try {
    const embedding = await generateEmbedding(message);
    const embeddingStr = `[${embedding.join(",")}]`;

    const results = await db.$queryRaw<BookmarkResult[]>`
      SELECT b.id, b.url, b.title, b.folder, b."aiCategory",
             1 - (be.embedding <=> ${embeddingStr}::vector) AS similarity
      FROM "Bookmark" b
      JOIN "BookmarkEmbedding" be ON b.id = be."bookmarkId"
      WHERE b."userId" = ${userId}
        AND b."deletedAt" IS NULL
      ORDER BY be.embedding <=> ${embeddingStr}::vector
      LIMIT 8
    `;

    // If vector search returned results, use them; otherwise fall back to keyword search
    if (results.length > 0) {
      bookmarks = results;
    } else {
      bookmarks = await keywordSearch();
    }
  } catch {
    // Vector search failed (e.g. no embeddings table) — use keyword search
    bookmarks = await keywordSearch();
  }

  // Build system prompt
  const bookmarkContext =
    bookmarks.length > 0
      ? bookmarks
          .map(
            (b, i) =>
              `[${i + 1}] ${b.title || "Untitled"} — ${b.url}${b.folder ? ` (folder: ${b.folder})` : ""}${b.aiCategory ? ` [${b.aiCategory}]` : ""}`
          )
          .join("\n")
      : "No relevant bookmarks found.";

  const systemPrompt = `You are a helpful assistant for a bookmark manager called Linknest. The user has asked a question about their bookmarks.

Here are the most relevant bookmarks from their collection:

${bookmarkContext}

Answer the user's question based on these bookmarks. When referencing a bookmark, cite it using its number like [1], [2], etc. Be concise and helpful. If none of the bookmarks are relevant, say so honestly.`;

  // Set up conversation and save user message BEFORE streaming
  let convId = conversationId;

  if (convId) {
    // Verify ownership
    const existing = await db.conversation.findFirst({
      where: { id: convId, userId },
    });
    if (!existing) convId = undefined;
  }

  let conv: { id: string };

  if (!convId) {
    conv = await db.conversation.create({
      data: {
        userId,
        title: message.slice(0, 80),
      },
    });
  } else {
    conv = await db.conversation.update({
      where: { id: convId },
      data: { updatedAt: new Date() },
    });
  }

  // Save user message
  await db.message.create({
    data: {
      conversationId: conv.id,
      role: "user",
      content: message,
      citedBookmarkIds: [],
    },
  });

  // Build citations metadata (top 5 relevant bookmarks)
  const relevant = bookmarks.slice(0, 5);
  const citationsMeta = relevant.map((b) => ({
    id: b.id,
    title: b.title,
    url: b.url,
  }));

  // Route to a cheap model for simple lookups, the stronger model for analytical asks
  const { model: routedModel } = routeChatModel(message);
  const callStart = Date.now();

  const stream = getBedrockClient().messages.stream(
    {
      model: getBedrockModelId(routedModel),
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: "user", content: message }],
    },
    { signal: req.signal },
  );

  let fullText = "";

  const readable = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();

      // First send citations metadata
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ type: "citations", citations: citationsMeta, conversationId: conv.id })}\n\n`
        )
      );

      for await (const chunk of stream) {
        if (
          chunk.type === "content_block_delta" &&
          chunk.delta.type === "text_delta"
        ) {
          const text = chunk.delta.text;
          fullText += text;
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ type: "text", text })}\n\n`
            )
          );
        }
      }

      const finalMessage = await stream.finalMessage();
      void logAiCall({
        userId,
        provider: "bedrock",
        model: routedModel,
        task: "chat",
        inputTokens: finalMessage.usage.input_tokens,
        outputTokens: finalMessage.usage.output_tokens,
        latencyMs: Date.now() - callStart,
        baselineModel: routedModel !== STRONG_CHAT_MODEL ? STRONG_CHAT_MODEL : undefined,
      });

      // Save assistant message to DB after streaming completes
      const citedIds = relevant.map((b) => b.id);
      await db.message.create({
        data: {
          conversationId: conv.id,
          role: "assistant",
          content: fullText,
          citedBookmarkIds: citedIds,
        },
      });

      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify({ type: "done" })}\n\n`)
      );
      controller.close();
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
