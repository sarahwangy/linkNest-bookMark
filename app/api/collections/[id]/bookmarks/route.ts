export const runtime = "nodejs";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = session.user.id;
  const { id: collectionId } = await params;

  // Verify ownership
  const col = await db.collection.findFirst({ where: { id: collectionId, userId } });
  if (!col) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { bookmarkId } = await req.json();
  await db.collectionBookmark.upsert({
    where: { collectionId_bookmarkId: { collectionId, bookmarkId } },
    create: { collectionId, bookmarkId },
    update: {},
  });
  return NextResponse.json({ added: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = session.user.id;
  const { id: collectionId } = await params;

  const col = await db.collection.findFirst({ where: { id: collectionId, userId } });
  if (!col) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { bookmarkId } = await req.json();
  await db.collectionBookmark.deleteMany({ where: { collectionId, bookmarkId } });
  return NextResponse.json({ removed: true });
}
