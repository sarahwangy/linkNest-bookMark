import Link from "next/link";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { BookmarkList } from "@/components/bookmarks/bookmark-list";

interface TagsPageProps {
  searchParams: Promise<{ tag?: string }>;
}

function tagFontSize(count: number): string {
  if (count < 5) return "text-xs";
  if (count < 15) return "text-sm";
  if (count < 30) return "text-base";
  return "text-lg";
}

export default async function TagsPage({ searchParams }: TagsPageProps) {
  const session = await auth();
  if (!session?.user?.id) return null;

  const userId = session.user.id;
  const { tag: selectedTag } = await searchParams;

  if (selectedTag) {
    const taggedBookmarks = await db.bookmark.findMany({
      where: { userId, deletedAt: null, aiTags: { has: selectedTag } },
      include: { account: { select: { label: true, color: true } } },
      orderBy: { addDate: "desc" },
      take: 100,
    });

    return (
      <div className="space-y-4">
        <div>
          <Link
            href="/tags"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            ← All tags
          </Link>
        </div>
        <div>
          <h1 className="text-2xl font-bold">#{selectedTag}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {taggedBookmarks.length} bookmark{taggedBookmarks.length !== 1 ? "s" : ""}
          </p>
        </div>
        <BookmarkList bookmarks={taggedBookmarks} />
      </div>
    );
  }

  // No tag selected — build tag cloud
  const bookmarks = await db.bookmark.findMany({
    where: { userId, deletedAt: null, aiTags: { isEmpty: false } },
    select: { aiTags: true },
  });

  const tagCounts: Record<string, number> = {};
  for (const bm of bookmarks) {
    for (const tag of bm.aiTags) {
      tagCounts[tag] = (tagCounts[tag] ?? 0) + 1;
    }
  }
  const sortedTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Tags</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Browse bookmarks by AI-generated tags
        </p>
      </div>

      {sortedTags.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          No tags yet. Run AI Enrichment in Settings to generate tags.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {sortedTags.map(([tag, count]) => (
            <Link
              key={tag}
              href={`/tags?tag=${encodeURIComponent(tag)}`}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-border bg-card hover:bg-muted/50 transition-colors ${tagFontSize(count)}`}
            >
              <span className="font-medium">#{tag}</span>
              <span className="text-muted-foreground text-xs">{count}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
