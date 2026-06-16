import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { BookOpen } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { ExternalLink } from "lucide-react";
import { ReadLaterButton } from "@/components/bookmarks/ReadLaterButton";

export default async function ReadingListPage() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;

  const bookmarks = await db.bookmark.findMany({
    where: { userId, deletedAt: null, aiTags: { has: "__read_later__" } },
    include: { account: { select: { label: true, color: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <BookOpen className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-2xl font-bold">Reading List</h1>
          <p className="text-sm text-muted-foreground">{bookmarks.length} saved for later</p>
        </div>
      </div>

      {bookmarks.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">
          No bookmarks saved for later. Open a bookmark and click &quot;Save for Later&quot;.
        </div>
      ) : (
        <div className="space-y-2">
          {bookmarks.map((bm) => (
            <div key={bm.id} className="flex items-start gap-3 p-3 rounded-lg border border-border bg-card hover:bg-muted/30 transition-colors">
              <div className="mt-0.5 shrink-0">
                {bm.favicon ? (
                  <Image src={bm.favicon} alt="" width={16} height={16} className="rounded-sm" unoptimized />
                ) : (
                  <div className="h-4 w-4 rounded-sm bg-muted" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <a href={bm.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium hover:text-primary truncate flex items-center gap-1">
                    {bm.title}
                    <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
                  </a>
                </div>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <Badge variant="outline" className="text-xs py-0 h-4" style={{ borderColor: bm.account.color ?? "#7c3aed", color: bm.account.color ?? "#7c3aed" }}>
                    {bm.account.label}
                  </Badge>
                  {bm.aiCategory && <Badge variant="secondary" className="text-xs py-0 h-4">{bm.aiCategory}</Badge>}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <ReadLaterButton bookmarkId={bm.id} initial={true} />
                <Link href={`/bookmarks/${bm.id}`} className="text-xs text-muted-foreground hover:text-foreground">
                  Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
