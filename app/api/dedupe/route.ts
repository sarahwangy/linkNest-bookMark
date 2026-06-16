import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { requireToken } from "@/lib/auth-server";
import { db } from "@/lib/db";

export const runtime = "nodejs";

type BookmarkWithAccount = {
  id: string;
  url: string;
  urlNormalized: string;
  title: string;
  favicon: string | null;
  addDate: Date;
  folder: string | null;
  account: { label: string; color: string | null };
};

export type DupeGroup = {
  urlNormalized: string;
  bookmarks: BookmarkWithAccount[];
};

export async function GET(req: NextRequest) {
  const session = await auth();
  let userId = session?.user?.id ?? null;

  if (!userId) {
    const authHeader = req.headers.get("authorization");
    userId = await requireToken(authHeader);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const dupeUrls = await db.bookmark
    .groupBy({
      by: ["urlNormalized"],
      where: { userId, deletedAt: null },
      having: { urlNormalized: { _count: { gt: 1 } } },
    })
    .then((rows) => rows.map((r) => r.urlNormalized));

  if (dupeUrls.length === 0) {
    return NextResponse.json({ groups: [], totalDupes: 0, wouldRemove: 0 });
  }

  const dupes = await db.bookmark.findMany({
    where: {
      userId,
      deletedAt: null,
      urlNormalized: { in: dupeUrls },
    },
    select: {
      id: true,
      url: true,
      urlNormalized: true,
      title: true,
      favicon: true,
      addDate: true,
      folder: true,
      account: { select: { label: true, color: true } },
    },
    orderBy: [{ urlNormalized: "asc" }, { addDate: "asc" }],
  });

  // Group by urlNormalized
  const groupMap = new Map<string, BookmarkWithAccount[]>();
  for (const b of dupes) {
    const list = groupMap.get(b.urlNormalized) ?? [];
    list.push(b);
    groupMap.set(b.urlNormalized, list);
  }

  const groups: DupeGroup[] = [];
  for (const [urlNormalized, bookmarks] of groupMap) {
    if (bookmarks.length >= 2) {
      groups.push({ urlNormalized, bookmarks });
    }
  }

  const totalDupes = groups.reduce((sum, g) => sum + g.bookmarks.length, 0);
  const wouldRemove = groups.reduce((sum, g) => sum + g.bookmarks.length - 1, 0);

  return NextResponse.json({ groups, totalDupes, wouldRemove });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  let userId = session?.user?.id ?? null;

  if (!userId) {
    const authHeader = req.headers.get("authorization");
    userId = await requireToken(authHeader);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  let body: { ids?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { ids } = body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "ids must be a non-empty array" }, { status: 400 });
  }

  const stringIds = ids.filter((id): id is string => typeof id === "string");
  if (stringIds.length === 0) {
    return NextResponse.json({ error: "ids must contain strings" }, { status: 400 });
  }

  const result = await db.bookmark.updateMany({
    where: { id: { in: stringIds }, userId },
    data: { deletedAt: new Date() },
  });

  return NextResponse.json({ deleted: result.count });
}
