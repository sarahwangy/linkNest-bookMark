export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { requireToken } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { classifyBookmark } from "@/lib/claude";
import { generateEmbedding } from "@/lib/openai";

async function getUserId(request: Request): Promise<string | null> {
  const session = await auth();
  if (session?.user?.id) return session.user.id;
  const authHeader = request.headers.get("authorization");
  return requireToken(authHeader);
}

export async function GET(request: Request) {
  const userId = await getUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const countOnly = searchParams.get("count") === "true";

  if (countOnly) {
    const count = await db.bookmark.count({
      where: { userId, deletedAt: null, aiCategory: null },
    });
    return NextResponse.json({ pending: count });
  }

  const bookmarks = await db.bookmark.findMany({
    where: { userId, deletedAt: null, aiCategory: null },
    select: { id: true, url: true, title: true, ogDescription: true },
  });

  const total = bookmarks.length;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let processed = 0;

      for (const bookmark of bookmarks) {
        const currentHost = (() => {
          try {
            return new URL(bookmark.url).hostname;
          } catch {
            return bookmark.url;
          }
        })();

        try {
          // Classify
          const result = await classifyBookmark({
            url: bookmark.url,
            title: bookmark.title,
            ogDescription: bookmark.ogDescription,
          });
          await db.bookmark.update({
            where: { id: bookmark.id },
            data: { aiCategory: result.category, aiTags: result.tags },
          });

          // Embed
          const text = `${bookmark.title} ${bookmark.url}`;
          const embedding = await generateEmbedding(text);
          const vector = `[${embedding.join(",")}]`;
          await db.$executeRaw`
            INSERT INTO "BookmarkEmbedding" ("bookmarkId", "embedding")
            VALUES (${bookmark.id}, ${vector}::vector)
            ON CONFLICT ("bookmarkId") DO UPDATE SET "embedding" = EXCLUDED."embedding"
          `;
        } catch {
          // skip errors, continue
        }

        processed++;
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ processed, total, current: currentHost })}\n\n`
          )
        );
      }

      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ done: true, processed, total })}\n\n`
        )
      );
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}
