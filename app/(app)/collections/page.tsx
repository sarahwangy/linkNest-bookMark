import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import Link from "next/link";
import { NewCollectionForm } from "./NewCollectionForm";

export default async function CollectionsPage() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;

  const collections = await db.collection.findMany({
    where: { userId },
    include: { _count: { select: { items: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Collections</h1>
          <p className="text-sm text-muted-foreground">{collections.length} collections</p>
        </div>
        <NewCollectionForm />
      </div>

      {collections.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground text-sm">
          No collections yet. Create one to organize your bookmarks.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((col) => (
            <Link
              key={col.id}
              href={`/collections/${col.id}`}
              className="flex items-start gap-3 p-4 rounded-lg border border-border bg-card hover:bg-muted/30 transition-colors"
            >
              <span className="text-2xl shrink-0">{col.emoji ?? "📁"}</span>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{col.name}</p>
                {col.description && (
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{col.description}</p>
                )}
                <p className="text-xs text-muted-foreground mt-1">{col._count.items} bookmarks</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
