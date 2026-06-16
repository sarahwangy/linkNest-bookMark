import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import DeadLinksClient, { type DeadBookmark } from "./DeadLinksClient";

export default async function DeadPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  const userId = session.user.id;

  const [deadBookmarks, totalBookmarks] = await Promise.all([
    db.bookmark.findMany({
      where: { userId, deletedAt: null, isDead: true },
      select: {
        id: true,
        url: true,
        title: true,
        favicon: true,
        httpStatus: true,
        lastCheckedAt: true,
        account: { select: { label: true, color: true } },
      },
      orderBy: { lastCheckedAt: "desc" },
    }),
    db.bookmark.count({ where: { userId, deletedAt: null } }),
  ]);

  const dead: DeadBookmark[] = deadBookmarks.map((b) => ({
    ...b,
    lastCheckedAt: b.lastCheckedAt?.toISOString() ?? null,
  }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Dead Links</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Scan your bookmarks for broken or unreachable URLs.
        </p>
      </div>
      <DeadLinksClient initialDead={dead} totalBookmarks={totalBookmarks} />
    </div>
  );
}
