export const runtime = "nodejs";

import { auth } from "@/lib/auth";
import { requireToken } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { NextRequest } from "next/server";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  let userId = session?.user?.id ?? null;
  if (!userId) {
    userId = await requireToken(req.headers.get("authorization"));
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const { id } = await params;

  // Verify ownership
  const bookmark = await db.bookmark.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!bookmark) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const updated = await db.bookmark.update({
    where: { id },
    data: { deletedAt: body.deletedAt ? new Date(body.deletedAt) : new Date() },
    select: { id: true, deletedAt: true },
  });

  return Response.json(updated);
}
