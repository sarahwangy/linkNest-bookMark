export const runtime = "nodejs";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

type BookmarkWithAccount = Prisma.BookmarkGetPayload<{
  include: { account: { select: { label: true } } };
}>;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildHtml(bookmarks: BookmarkWithAccount[]): string {
  const byFolder = new Map<string, BookmarkWithAccount[]>();
  for (const bm of bookmarks) {
    const folder = bm.folder ?? "Bookmarks";
    if (!byFolder.has(folder)) byFolder.set(folder, []);
    byFolder.get(folder)!.push(bm);
  }

  let html =
    `<!DOCTYPE NETSCAPE-Bookmark-file-1>\n` +
    `<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n` +
    `<TITLE>Bookmarks</TITLE>\n` +
    `<H1>Bookmarks</H1>\n` +
    `<DL><p>\n`;

  for (const [folder, bms] of byFolder) {
    html += `    <DT><H3>${escapeHtml(folder)}</H3>\n    <DL><p>\n`;
    for (const bm of bms) {
      const ts = Math.floor(bm.addDate.getTime() / 1000);
      html += `        <DT><A HREF="${escapeHtml(bm.url)}" ADD_DATE="${ts}">${escapeHtml(bm.title)}</A>\n`;
    }
    html += `    </DL><p>\n`;
  }
  html += `</DL><p>`;
  return html;
}

function buildCsv(bookmarks: BookmarkWithAccount[]): string {
  const header = "title,url,folder,account,category,tags,addDate\n";
  const rows = bookmarks
    .map((bm) =>
      [
        bm.title,
        bm.url,
        bm.folder ?? "",
        bm.account.label,
        bm.aiCategory ?? "",
        bm.aiTags.join(";"),
        bm.addDate.toISOString(),
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");
  return header + rows;
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
  const userId = session.user.id;

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") ?? "html";
  const account = searchParams.get("account");
  const category = searchParams.get("category");

  const bookmarks = await db.bookmark.findMany({
    where: {
      userId,
      deletedAt: null,
      ...(account && account !== "all" ? { account: { label: account } } : {}),
      ...(category && category !== "all" ? { aiCategory: category } : {}),
    },
    include: { account: { select: { label: true } } },
    orderBy: { addDate: "desc" },
  });

  if (format === "csv") {
    const csv = buildCsv(bookmarks);
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="linknest-bookmarks.csv"`,
      },
    });
  }

  const html = buildHtml(bookmarks);
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="linknest-bookmarks-${new Date().toISOString().slice(0, 10)}.html"`,
    },
  });
}
