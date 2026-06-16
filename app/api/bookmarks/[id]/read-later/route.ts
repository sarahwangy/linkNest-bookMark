export const runtime = "nodejs";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = session.user.id;
  const { id } = await params;

  const bookmark = await db.bookmark.findFirst({
    where: { id, userId, deletedAt: null },
    select: { aiTags: true },
  });
  if (!bookmark) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const hasTag = bookmark.aiTags.includes("__read_later__");
  await db.bookmark.update({
    where: { id },
    data: {
      aiTags: hasTag
        ? bookmark.aiTags.filter((t) => t !== "__read_later__")
        : [...bookmark.aiTags, "__read_later__"],
    },
  });
  return NextResponse.json({ readLater: !hasTag });
}
