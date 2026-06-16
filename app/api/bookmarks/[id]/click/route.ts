export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  await db.bookmark.update({
    where: { id },
    data: { clickCount: { increment: 1 }, lastClickedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
