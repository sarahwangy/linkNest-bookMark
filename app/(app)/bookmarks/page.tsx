import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { BulkBookmarkList } from "@/components/bookmarks/BulkBookmarkList";
import { Input } from "@/components/ui/input";
import { ExportButton } from "./ExportButton";

interface BookmarksPageProps {
  searchParams: Promise<{
    q?: string;
    account?: string;
    category?: string;
    folder?: string;
    date?: string;
    dead?: string;
    page?: string;
  }>;
}

const PAGE_SIZE = 50;

// Chrome root folders that aren't meaningful to users
const CHROME_ROOTS = new Set(["Bookmarks bar", "Other Bookmarks", "Mobile Bookmarks", "Imported"]);

function extractTopFolders(folderPaths: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const path of folderPaths) {
    const parts = path.split("/").filter(Boolean).filter((p) => !CHROME_ROOTS.has(p));
    if (parts.length === 0) continue;
    // Use first meaningful segment as the top-level folder label
    const key = parts[0];
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

export default async function BookmarksPage({ searchParams }: BookmarksPageProps) {
  const session = await auth();
  if (!session?.user?.id) return null;

  const params = await searchParams;
  const userId = session.user.id;
  const page = Math.max(1, parseInt(params.page ?? "1", 10));
  const skip = (page - 1) * PAGE_SIZE;

  const where = {
    userId,
    deletedAt: null,
    ...(params.account && params.account !== "all" ? { account: { label: params.account } } : {}),
    ...(params.category && params.category !== "all" ? { aiCategory: params.category } : {}),
    // folder filter: match if the folder path contains the selected folder name as a segment
    ...(params.folder && params.folder !== "all"
      ? { folder: { contains: params.folder, mode: "insensitive" as const } }
      : {}),
    ...(params.date
      ? {
          addDate: {
            gte: new Date(`${params.date}T00:00:00.000Z`),
            lte: new Date(`${params.date}T23:59:59.999Z`),
          },
        }
      : {}),
    ...(params.dead === "true" ? { isDead: true } : {}),
    ...(params.q
      ? {
          OR: [
            { title: { contains: params.q, mode: "insensitive" as const } },
            { url: { contains: params.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [bookmarks, total, accounts, categories, allFolderRows] = await Promise.all([
    db.bookmark.findMany({
      where,
      include: { account: { select: { label: true, color: true } } },
      orderBy: { addDate: "desc" },
      take: PAGE_SIZE,
      skip,
    }),
    db.bookmark.count({ where }),
    db.account.findMany({ where: { userId }, select: { label: true } }),
    db.bookmark.groupBy({
      by: ["aiCategory"],
      where: { userId, deletedAt: null, aiCategory: { not: null } },
      _count: { aiCategory: true },
    }),
    db.bookmark.findMany({
      where: { userId, deletedAt: null, folder: { not: null } },
      select: { folder: true },
    }),
  ]);

  const topFolders = extractTopFolders(
    allFolderRows.map((r: { folder: string | null }) => r.folder!).filter(Boolean)
  );
  const sortedFolders = [...topFolders.entries()].sort((a, b) => b[1] - a[1]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Bookmarks</h1>
          {params.date && (
            <p className="text-sm text-muted-foreground mt-0.5">
              Showing bookmarks added on <strong>{params.date}</strong>
              {" · "}<a href="/bookmarks" className="text-primary hover:underline">Clear filter</a>
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{total} total</span>
          <ExportButton />
        </div>
      </div>

      <form className="flex gap-2 flex-wrap">
        <Input
          name="q"
          placeholder="Search title or URL..."
          defaultValue={params.q}
          className="w-64"
        />
        <select
          name="account"
          title="Filter by account"
          defaultValue={params.account ?? "all"}
          className="h-9 px-3 text-sm border border-input rounded-md bg-background"
        >
          <option value="all">All accounts</option>
          {accounts.map((a) => (
            <option key={a.label} value={a.label}>{a.label}</option>
          ))}
        </select>
        <select
          name="category"
          title="Filter by category"
          defaultValue={params.category ?? "all"}
          className="h-9 px-3 text-sm border border-input rounded-md bg-background"
        >
          <option value="all">All categories</option>
          {categories.map((c) =>
            c.aiCategory ? (
              <option key={c.aiCategory} value={c.aiCategory}>{c.aiCategory}</option>
            ) : null
          )}
        </select>
        <select
          name="folder"
          title="Filter by folder"
          defaultValue={params.folder ?? "all"}
          className="h-9 px-3 text-sm border border-input rounded-md bg-background"
        >
          <option value="all">All folders</option>
          {sortedFolders.map(([name, count]) => (
            <option key={name} value={name}>
              {name} ({count})
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
        >
          Filter
        </button>
      </form>

      <BulkBookmarkList bookmarks={bookmarks.map(bm => ({ ...bm, addDate: bm.addDate.toISOString() }))} />

      {totalPages > 1 && (
        <div className="flex justify-center gap-2 pt-4">
          {page > 1 && (
            <a
              href={`?page=${page - 1}&q=${params.q ?? ""}&account=${params.account ?? ""}&category=${params.category ?? ""}&folder=${params.folder ?? ""}`}
              className="px-3 py-1 text-sm border rounded hover:bg-muted"
            >
              Previous
            </a>
          )}
          <span className="px-3 py-1 text-sm text-muted-foreground">
            {page} / {totalPages}
          </span>
          {page < totalPages && (
            <a
              href={`?page=${page + 1}&q=${params.q ?? ""}&account=${params.account ?? ""}&category=${params.category ?? ""}&folder=${params.folder ?? ""}`}
              className="px-3 py-1 text-sm border rounded hover:bg-muted"
            >
              Next
            </a>
          )}
        </div>
      )}
    </div>
  );
}
