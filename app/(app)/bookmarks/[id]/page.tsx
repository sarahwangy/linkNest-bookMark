import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, ArrowLeft, Folder, Calendar, Eye, Globe } from "lucide-react";
import { ReadLaterButton } from "@/components/bookmarks/ReadLaterButton";
import { AddToCollection } from "@/app/(app)/collections/AddToCollection";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function BookmarkDetailPage({ params }: Props) {
  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;
  const { id } = await params;

  const bookmark = await db.bookmark.findFirst({
    where: { id, userId, deletedAt: null },
    include: { account: { select: { label: true, color: true } } },
  });
  if (!bookmark) notFound();

  // Fetch similar bookmarks via internal API call
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  let similar: Array<{ id: string; title: string; url: string; favicon: string | null; aiCategory: string | null }> = [];
  try {
    const res = await fetch(`${baseUrl}/api/bookmarks/${id}/similar`, {
      headers: { cookie: "" }, // server-side, no cookie forwarding needed since auth uses session
    });
    if (res.ok) {
      const data = await res.json();
      similar = data.similar ?? [];
    }
  } catch {
    // no embeddings
  }

  const isReadLater = bookmark.aiTags.includes("__read_later__");

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-2">
        <Link href="/bookmarks" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Bookmarks
        </Link>
      </div>

      <div className="flex items-start gap-4">
        {bookmark.favicon ? (
          <Image src={bookmark.favicon} alt="" width={32} height={32} className="rounded mt-1 shrink-0" unoptimized />
        ) : (
          <div className="h-8 w-8 rounded bg-muted shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold leading-tight">{bookmark.title}</h1>
          <a href={bookmark.url} target="_blank" rel="noopener noreferrer"
            className="text-sm text-primary hover:underline flex items-center gap-1 mt-1 truncate">
            {bookmark.url}
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>
      </div>

      {bookmark.ogImage && (
        <img src={bookmark.ogImage} alt="" className="w-full rounded-lg border border-border object-cover max-h-48" />
      )}

      {bookmark.ogDescription && (
        <p className="text-sm text-muted-foreground leading-relaxed">{bookmark.ogDescription}</p>
      )}

      {bookmark.summary && (
        <div className="p-4 rounded-lg bg-muted/50 border border-border">
          <p className="text-sm font-medium mb-1">AI Summary</p>
          <p className="text-sm text-muted-foreground">{bookmark.summary}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Badge variant="outline" style={{ borderColor: bookmark.account.color ?? "#7c3aed", color: bookmark.account.color ?? "#7c3aed" }}>
            {bookmark.account.label}
          </Badge>
        </div>
        {bookmark.folder && (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Folder className="h-4 w-4 shrink-0" />
            <span className="truncate">{bookmark.folder.split("/").filter(Boolean).join(" › ")}</span>
          </div>
        )}
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>Added {bookmark.addDate.toLocaleDateString()}</span>
        </div>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Eye className="h-4 w-4" />
          <span>{bookmark.clickCount} clicks</span>
        </div>
        {bookmark.httpStatus && (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Globe className="h-4 w-4" />
            <span>HTTP {bookmark.httpStatus}</span>
          </div>
        )}
        {bookmark.isDead && (
          <Badge variant="destructive">Dead Link</Badge>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {bookmark.aiCategory && <Badge variant="secondary">{bookmark.aiCategory}</Badge>}
        {bookmark.aiTags.filter((t: string) => t !== "__read_later__").map((tag: string) => (
          <Badge key={tag} variant="outline" className="text-muted-foreground">{tag}</Badge>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <a href={bookmark.url} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90">
          <ExternalLink className="h-4 w-4" /> Open Link
        </a>
        <ReadLaterButton bookmarkId={bookmark.id} initial={isReadLater} />
        <AddToCollection bookmarkId={bookmark.id} />
      </div>

      {similar.length > 0 && (
        <div>
          <h2 className="text-base font-semibold mb-3">Similar Bookmarks</h2>
          <div className="space-y-2">
            {similar.map((s) => (
              <Link key={s.id} href={`/bookmarks/${s.id}`}
                className="flex items-center gap-3 p-2.5 rounded-lg border border-border hover:bg-muted/30 transition-colors">
                {s.favicon ? (
                  <Image src={s.favicon} alt="" width={14} height={14} className="rounded shrink-0" unoptimized />
                ) : (
                  <div className="h-3.5 w-3.5 rounded bg-muted shrink-0" />
                )}
                <span className="text-sm truncate flex-1">{s.title}</span>
                {s.aiCategory && <Badge variant="secondary" className="text-xs py-0 h-4">{s.aiCategory}</Badge>}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
