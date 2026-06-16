export const runtime = "nodejs";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ similar: [] });
  const userId = session.user.id;
  const { id } = await params;

  try {
    const similar = await db.$queryRaw<Array<{
      id: string; title: string; url: string;
      favicon: string | null; aiCategory: string | null; similarity: number;
    }>>`
      SELECT b.id, b.title, b.url, b.favicon, b."aiCategory",
        1 - (be2.embedding <=> be1.embedding) as similarity
      FROM "BookmarkEmbedding" be1
      JOIN "BookmarkEmbedding" be2 ON be2."bookmarkId" != be1."bookmarkId"
      JOIN "Bookmark" b ON b.id = be2."bookmarkId"
      WHERE be1."bookmarkId" = ${id}
        AND b."userId" = ${userId}
        AND b."deletedAt" IS NULL
      ORDER BY be2.embedding <=> be1.embedding
      LIMIT 5
    `;
    return NextResponse.json({ similar });
  } catch {
    return NextResponse.json({ similar: [] });
  }
}
