"use client";

import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { ExternalLink } from "lucide-react";

export interface TimelineBookmark {
  id: string;
  url: string;
  title: string;
  favicon: string | null;
  addDate: string; // ISO
  folder: string | null;
  aiCategory: string | null;
  account: { label: string; color: string | null };
}

export interface MonthGroup {
  month: string; // "2025-10"
  label: string; // "October 2025"
  bookmarks: TimelineBookmark[];
}

interface TimelineClientProps {
  groups: MonthGroup[];
  availableYears: number[];
  selectedYear: number;
  totalCount: number;
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function getDayLabel(iso: string): string {
  const d = new Date(iso);
  return String(d.getUTCDate());
}

export function TimelineClient({
  groups,
  availableYears,
  selectedYear,
  totalCount,
}: TimelineClientProps) {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-2xl font-bold">Timeline</h1>
          <span className="text-sm text-muted-foreground">
            {totalCount.toLocaleString()} bookmark{totalCount !== 1 ? "s" : ""} in {selectedYear}
          </span>
        </div>

        {/* Year selector */}
        <div className="flex flex-wrap gap-2">
          {availableYears.map((year) => (
            <a
              key={year}
              href={`?year=${year}`}
              className={
                year === selectedYear
                  ? "px-3 py-1 text-sm rounded-full bg-primary text-primary-foreground font-medium"
                  : "px-3 py-1 text-sm rounded-full border border-border text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
              }
            >
              {year}
            </a>
          ))}
        </div>
      </div>

      {/* Empty state */}
      {groups.length === 0 && (
        <div className="text-center py-16 text-muted-foreground text-sm">
          No bookmarks found for {selectedYear}.
        </div>
      )}

      {/* Month sections */}
      {groups.map((group) => (
        <section key={group.month}>
          {/* Month header */}
          <div className="flex items-center gap-3 mb-4">
            <h2 className="text-sm font-semibold text-foreground whitespace-nowrap">
              {group.label}
            </h2>
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              · {group.bookmarks.length.toLocaleString()} bookmark{group.bookmarks.length !== 1 ? "s" : ""}
            </span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Bookmark grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
            {group.bookmarks.map((bm) => (
              <BookmarkCard key={bm.id} bookmark={bm} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function BookmarkCard({ bookmark: bm }: { bookmark: TimelineBookmark }) {
  const domain = getDomain(bm.url);
  const day = getDayLabel(bm.addDate);

  return (
    <div className="flex flex-col gap-1.5 p-2.5 rounded-lg border border-border bg-card hover:bg-muted/30 transition-colors min-w-0">
      {/* Title row */}
      <div className="flex items-start gap-1.5 min-w-0">
        <div className="mt-0.5 shrink-0">
          {bm.favicon ? (
            <Image
              src={bm.favicon}
              alt=""
              width={14}
              height={14}
              className="rounded-sm"
              unoptimized
            />
          ) : (
            <div className="h-3.5 w-3.5 rounded-sm bg-muted" />
          )}
        </div>
        <a
          href={bm.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-medium leading-snug hover:text-primary line-clamp-2 flex-1 min-w-0"
          title={bm.title}
        >
          {bm.title}
        </a>
        <ExternalLink className="h-2.5 w-2.5 shrink-0 mt-0.5 text-muted-foreground/60" />
      </div>

      {/* Domain */}
      {domain && (
        <span className="text-xs text-muted-foreground truncate">{domain}</span>
      )}

      {/* Footer: account badge + day */}
      <div className="flex items-center justify-between gap-1 mt-auto">
        <Badge
          variant="outline"
          className="text-xs py-0 h-4 max-w-[70%] truncate"
          style={{
            borderColor: bm.account.color ?? "#7c3aed",
            color: bm.account.color ?? "#7c3aed",
          }}
        >
          {bm.account.label}
        </Badge>
        <span className="text-xs text-muted-foreground shrink-0">
          day {day}
        </span>
      </div>
    </div>
  );
}
