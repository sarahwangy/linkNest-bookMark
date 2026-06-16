export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { requireToken } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { normalizeUrl } from "@/lib/url";
import { inngest } from "@/lib/inngest-client";
import * as cheerio from "cheerio";

interface BookmarkEntry {
  url: string;
  title: string;
  folder: string;
  addDate: string;
}

function parseBookmarks(html: string): BookmarkEntry[] {
  const $ = cheerio.load(html);
  const results: BookmarkEntry[] = [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function walk(el: any, path: string[]) {
    $(el)
      .children("dt")
      .each((_, dt) => {
        const a = $(dt).children("a");
        const h3 = $(dt).children("h3");
        if (a.length) {
          const href = a.attr("href");
          const title = a.text().trim();
          const addDateRaw = a.attr("add_date");
          const addDate = addDateRaw
            ? new Date(parseInt(addDateRaw) * 1000).toISOString()
            : new Date().toISOString();
          if (href && href.startsWith("http")) {
            results.push({
              url: href,
              title: title || href,
              folder: path.join("/"),
              addDate,
            });
          }
        } else if (h3.length) {
          const folderName = h3.text().trim();
          const dl = $(dt).next("dl");
          if (dl.length) walk(dl[0], [...path, folderName]);
        }
      });
  }

  $("dl")
    .first()
    .each((_, dl) => walk(dl, []));

  return results;
}

export async function POST(req: NextRequest) {
  // Auth: session or token
  const session = await auth();
  let userId = session?.user?.id ?? null;
  if (!userId) {
    userId = await requireToken(req.headers.get("authorization"));
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data" },
      { status: 400 }
    );
  }

  const fileField = formData.get("file");
  const accountLabel =
    (formData.get("accountLabel") as string | null) ?? "Chrome Import";

  if (!fileField || typeof fileField === "string") {
    return NextResponse.json(
      { error: "Missing file field" },
      { status: 400 }
    );
  }

  const html = await fileField.text();
  if (!html.trim()) {
    return NextResponse.json({ error: "Empty file" }, { status: 400 });
  }

  const entries = parseBookmarks(html);
  const total = entries.length;

  // Upsert account
  const account = await db.account.upsert({
    where: { userId_label: { userId, label: accountLabel } },
    update: { lastSyncAt: new Date() },
    create: {
      userId,
      label: accountLabel,
      browser: "chrome",
      lastSyncAt: new Date(),
    },
  });

  let imported = 0;
  let skipped = 0;

  for (const entry of entries) {
    let urlNormalized: string;
    try {
      urlNormalized = normalizeUrl(entry.url);
    } catch {
      skipped++;
      continue;
    }

    const existing = await db.bookmark.findFirst({
      where: { accountId: account.id, urlNormalized },
    });

    if (existing) {
      skipped++;
    } else {
      let hostname: string;
      try {
        hostname = new URL(entry.url).hostname;
      } catch {
        skipped++;
        continue;
      }

      const created = await db.bookmark.create({
        data: {
          userId,
          accountId: account.id,
          url: entry.url,
          urlNormalized,
          title: entry.title,
          folder: entry.folder || null,
          addDate: new Date(entry.addDate),
          favicon: `https://www.google.com/s2/favicons?domain=${hostname}&sz=64`,
        },
      });
      imported++;

      try {
        await inngest.send({
          name: "bookmark.created",
          data: { bookmarkId: created.id, url: entry.url },
        });
      } catch {
        // Inngest not configured — AI enrichment skipped
      }
    }
  }

  return NextResponse.json({ imported, skipped, total });
}
