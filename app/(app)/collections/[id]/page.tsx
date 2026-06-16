import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { RemoveFromCollection } from "./RemoveFromCollection";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function CollectionDetailPage({ params }: Props) {
  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;
  const { id } = await params;

  const collection = await db.collection.findFirst({
    where: { id, userId },
    include: {
      items: {
        include: {
          bookmark: {
            include: { account: { select: { label: true, color: true } } },
          },
        },
        orderBy: { addedAt: "desc" },
      },
    },
  });
  if (!collection) notFound();

  return (
    <div className="space-y-5">
      <Link href="/collections" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All Collections
      </Link>

      <div className="flex items-center gap-3">
        <span className="text-3xl">{collection.emoji ?? "📁"}</span>
        <div>
          <h1 className="text-2xl font-bold">{collection.name}</h1>
          {collection.description && <p className="text-sm text-muted-foreground">{collection.description}</p>}
          <p className="text-xs text-muted-foreground mt-0.5">{collection.items.length} bookmarks</p>
        </div>
      </div>

      {collection.items.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">
          No bookmarks in this collection. Go to a bookmark and add it.
        </div>
      ) : (
        <div className="space-y-2">
          {collection.items.map(({ bookmark: bm }) => (
            <div key={bm.id} className="flex items-start gap-3 p-3 rounded-lg border border-border bg-card hover:bg-muted/30 transition-colors">
              <div className="mt-0.5 shrink-0">
                {bm.favicon ? (
                  <Image src={bm.favicon} alt="" width={16} height={16} className="rounded-sm" unoptimized />
                ) : (
                  <div className="h-4 w-4 rounded-sm bg-muted" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <a href={bm.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium hover:text-primary truncate flex items-center gap-1">
                  {bm.title} <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
                </a>
                <div className="flex items-center gap-1.5 mt-1">
                  <Badge variant="outline" className="text-xs py-0 h-4" style={{ borderColor: bm.account.color ?? "#7c3aed", color: bm.account.color ?? "#7c3aed" }}>
                    {bm.account.label}
                  </Badge>
                  {bm.aiCategory && <Badge variant="secondary" className="text-xs py-0 h-4">{bm.aiCategory}</Badge>}
                </div>
              </div>
              <RemoveFromCollection collectionId={id} bookmarkId={bm.id} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
