export const runtime = "nodejs";

import { auth } from "@/lib/auth";
import { requireToken } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { NextRequest } from "next/server";

type BookmarkRow = {
  id: string;
  url: string;
};

type CheckResult = {
  id: string;
  isDead: boolean;
  httpStatus: number | null;
  finalUrl: string | null;
};

async function checkUrl(url: string): Promise<{ isDead: boolean; httpStatus: number | null; finalUrl: string | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    // Try HEAD first
    let response: Response;
    try {
      response = await fetch(url, {
        method: "HEAD",
        signal: controller.signal,
        redirect: "follow",
      });
      if (response.status === 405) {
        // Fall back to GET
        const controller2 = new AbortController();
        const timer2 = setTimeout(() => controller2.abort(), 5000);
        try {
          response = await fetch(url, {
            method: "GET",
            signal: controller2.signal,
            redirect: "follow",
          });
        } finally {
          clearTimeout(timer2);
        }
      }
    } catch {
      // HEAD failed, try GET
      const controller2 = new AbortController();
      const timer2 = setTimeout(() => controller2.abort(), 5000);
      try {
        response = await fetch(url, {
          method: "GET",
          signal: controller2.signal,
          redirect: "follow",
        });
      } finally {
        clearTimeout(timer2);
      }
    }

    const finalUrl = response.url !== url ? response.url : null;
    const isDead = response.status >= 400;
    return { isDead, httpStatus: response.status, finalUrl };
  } catch {
    // Network error, timeout, DNS failure
    return { isDead: true, httpStatus: null, finalUrl: null };
  } finally {
    clearTimeout(timer);
  }
}

async function processBookmark(bookmark: BookmarkRow): Promise<CheckResult> {
  const result = await checkUrl(bookmark.url);
  return { id: bookmark.id, ...result };
}

export async function POST(req: NextRequest) {
  // Auth
  const session = await auth();
  let userId = session?.user?.id ?? null;
  if (!userId) {
    userId = await requireToken(req.headers.get("authorization"));
    if (!userId) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  // Fetch all non-deleted bookmarks
  const bookmarks = await db.bookmark.findMany({
    where: { userId, deletedAt: null },
    select: { id: true, url: true },
  });

  const total = bookmarks.length;
  const BATCH_SIZE = 10;

  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();
  const encoder = new TextEncoder();

  const send = async (data: object) => {
    await writer.write(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
  };

  // Run checks in background
  (async () => {
    let checked = 0;
    let dead = 0;

    try {
      for (let i = 0; i < bookmarks.length; i += BATCH_SIZE) {
        const batch = bookmarks.slice(i, i + BATCH_SIZE);
        const results = await Promise.allSettled(
          batch.map((b) => processBookmark(b))
        );

        const updates: CheckResult[] = [];
        for (const r of results) {
          if (r.status === "fulfilled") {
            updates.push(r.value);
            checked++;
            if (r.value.isDead) dead++;
          } else {
            // Treat failed processing as dead
            const bookmark = batch[results.indexOf(r)];
            updates.push({ id: bookmark.id, isDead: true, httpStatus: null, finalUrl: null });
            checked++;
            dead++;
          }
        }

        // Batch update DB
        await Promise.all(
          updates.map((u) =>
            db.bookmark.update({
              where: { id: u.id },
              data: {
                isDead: u.isDead,
                httpStatus: u.httpStatus,
                lastCheckedAt: new Date(),
                ...(u.finalUrl ? { finalUrl: u.finalUrl } : {}),
              },
            })
          )
        );

        await send({ checked, total, dead });
      }

      await send({ done: true, checked, total, dead, alive: checked - dead });
    } catch (err) {
      await send({ error: String(err) });
    } finally {
      await writer.close();
    }
  })();

  return new Response(readable as unknown as ReadableStream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

export async function GET(req: NextRequest) {
  // Auth
  const session = await auth();
  let userId = session?.user?.id ?? null;
  if (!userId) {
    userId = await requireToken(req.headers.get("authorization"));
    if (!userId) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  const [total, dead] = await Promise.all([
    db.bookmark.count({ where: { userId, deletedAt: null } }),
    db.bookmark.count({ where: { userId, deletedAt: null, isDead: true } }),
  ]);

  return Response.json({ total, dead, alive: total - dead });
}
