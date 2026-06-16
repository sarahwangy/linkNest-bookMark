export const runtime = "nodejs";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = session.user.id;
  const { id } = await params;

  const collection = await db.collection.findFirst({
    where: { id, userId },
    include: {
      items: {
        include: { bookmark: { include: { account: { select: { label: true, color: true } } } } },
        orderBy: { addedAt: "desc" },
      },
    },
  });
  if (!collection) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ collection });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = session.user.id;
  const { id } = await params;

  const body = await req.json();
  const collection = await db.collection.updateMany({
    where: { id, userId },
    data: { name: body.name, description: body.description, emoji: body.emoji },
  });
  return NextResponse.json({ updated: collection.count });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = session.user.id;
  const { id } = await params;

  await db.collection.deleteMany({ where: { id, userId } });
  return NextResponse.json({ deleted: true });
}
