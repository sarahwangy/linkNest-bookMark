import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Folder } from "lucide-react";
import Link from "next/link";

interface TopFoldersProps {
  data: { name: string; count: number }[];
}

export function TopFolders({ data }: TopFoldersProps) {
  if (data.length === 0) return null;
  const max = data[0]?.count ?? 1;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Top Folders</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {data.map(({ name, count }) => (
          <Link
            key={name}
            href={`/bookmarks?folder=${encodeURIComponent(name)}`}
            className="flex items-center gap-2 group"
          >
            <Folder className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-xs truncate group-hover:text-primary">{name}</span>
                <span className="text-xs text-muted-foreground ml-2 shrink-0">{count}</span>
              </div>
              <div className="h-1 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary/60"
                  style={{ width: `${(count / max) * 100}%` }}
                />
              </div>
            </div>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
