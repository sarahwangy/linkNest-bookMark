"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";

interface MostVisitedProps {
  bookmarks: {
    id: string;
    url: string;
    title: string;
    favicon: string | null;
    clickCount: number;
    account: { label: string };
  }[];
}

export function MostVisited({ bookmarks }: MostVisitedProps) {
  if (bookmarks.length === 0) return null;
  const max = bookmarks[0]?.clickCount ?? 1;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5" /> Most Visited
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {bookmarks.map((bm) => (
          <a
            key={bm.id}
            href={bm.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 group hover:bg-muted/30 rounded p-1 -mx-1 transition-colors"
            onClick={() =>
              fetch(`/api/bookmarks/${bm.id}/click`, { method: "POST" }).catch(
                () => {}
              )
            }
          >
            {bm.favicon ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={bm.favicon}
                alt=""
                width={14}
                height={14}
                className="rounded-sm shrink-0"
              />
            ) : (
              <div className="h-3.5 w-3.5 rounded-sm bg-muted shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-xs truncate group-hover:text-primary">
                  {bm.title}
                </span>
                <span className="text-xs text-muted-foreground ml-2 shrink-0">
                  {bm.clickCount}
                </span>
              </div>
              <div className="h-1 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary/60 w-(--bar-width)"
                  style={{ "--bar-width": `${(bm.clickCount / max) * 100}%` } as React.CSSProperties}
                />
              </div>
            </div>
          </a>
        ))}
      </CardContent>
    </Card>
  );
}
