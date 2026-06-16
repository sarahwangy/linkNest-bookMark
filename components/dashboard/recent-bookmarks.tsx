import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExternalLink } from "lucide-react";
import Image from "next/image";

interface RecentBookmark {
  id: string;
  url: string;
  title: string;
  favicon: string | null;
  addDate: Date;
  folder: string | null;
  account: { label: string };
}

interface RecentBookmarksProps {
  bookmarks: RecentBookmark[];
}

const CHROME_ROOTS = new Set(["Bookmarks bar", "Other Bookmarks", "Mobile Bookmarks", "Imported"]);

function shortFolder(folder: string | null): string | null {
  if (!folder) return null;
  const parts = folder.split("/").filter((p) => !CHROME_ROOTS.has(p) && p.trim());
  return parts.slice(-2).join(" › ") || null;
}

export function RecentBookmarks({ bookmarks }: RecentBookmarksProps) {
  if (bookmarks.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Recently Added</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {bookmarks.map((bm) => (
          <a
            key={bm.id}
            href={bm.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-2 group hover:bg-muted/30 rounded p-1 -mx-1 transition-colors"
          >
            <div className="mt-0.5 shrink-0">
              {bm.favicon ? (
                <Image src={bm.favicon} alt="" width={14} height={14} className="rounded-sm" unoptimized />
              ) : (
                <div className="h-3.5 w-3.5 rounded-sm bg-muted" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-xs font-medium truncate group-hover:text-primary">{bm.title}</span>
                <ExternalLink className="h-2.5 w-2.5 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100" />
              </div>
              {shortFolder(bm.folder) && (
                <span className="text-xs text-muted-foreground">{shortFolder(bm.folder)}</span>
              )}
            </div>
            <span className="text-xs text-muted-foreground shrink-0 mt-0.5">
              {new Date(bm.addDate).toLocaleDateString("zh-CN", { month: "short", day: "numeric" })}
            </span>
          </a>
        ))}
      </CardContent>
    </Card>
  );
}
