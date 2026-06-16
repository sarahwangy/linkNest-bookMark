"use client";

import { useState, useEffect, useTransition } from "react";
import Image from "next/image";
import { ExternalLink } from "lucide-react";

type BookmarkItem = {
  id: string;
  url: string;
  urlNormalized: string;
  title: string;
  favicon: string | null;
  addDate: string;
  folder: string | null;
  account: { label: string; color: string | null };
};

type DupeGroup = {
  urlNormalized: string;
  bookmarks: BookmarkItem[];
};

type DedupeData = {
  groups: DupeGroup[];
  totalDupes: number;
  wouldRemove: number;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function DedupeClient() {
  const [data, setData] = useState<DedupeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Set of bookmark IDs marked for deletion
  const [toDelete, setToDelete] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dedupe");
      if (!res.ok) {
        setError(`Failed to load duplicates (${res.status})`);
        return;
      }
      const json = (await res.json()) as DedupeData;
      setData(json);
      // Default: mark all but the oldest (first in each group) for deletion
      const defaultDelete = new Set<string>();
      for (const group of json.groups) {
        for (let i = 1; i < group.bookmarks.length; i++) {
          defaultDelete.add(group.bookmarks[i].id);
        }
      }
      setToDelete(defaultDelete);
    } catch {
      setError("Network error — check your connection.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function selectOldest() {
    if (!data) return;
    const next = new Set<string>();
    for (const group of data.groups) {
      for (let i = 1; i < group.bookmarks.length; i++) {
        next.add(group.bookmarks[i].id);
      }
    }
    setToDelete(next);
  }

  function selectNewest() {
    if (!data) return;
    const next = new Set<string>();
    for (const group of data.groups) {
      for (let i = 0; i < group.bookmarks.length - 1; i++) {
        next.add(group.bookmarks[i].id);
      }
    }
    setToDelete(next);
  }

  function toggleBookmark(id: string) {
    setToDelete((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function handleRemove() {
    if (toDelete.size === 0) return;
    startTransition(async () => {
      try {
        const res = await fetch("/api/dedupe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: Array.from(toDelete) }),
        });
        if (!res.ok) {
          setError(`Delete failed (${res.status})`);
          return;
        }
        await load();
      } catch {
        setError("Network error during delete.");
      }
    });
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground animate-pulse">Scanning for duplicates…</p>;
  }

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (!data || data.groups.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No duplicate bookmarks found. Your collection is clean!
      </p>
    );
  }

  const groupCount = data.groups.length;
  const dupeCount = data.totalDupes;

  return (
    <div className="space-y-6">
      {/* Summary + actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Found <span className="font-medium text-foreground">{groupCount}</span> duplicate URL
          {groupCount !== 1 ? "s" : ""} across{" "}
          <span className="font-medium text-foreground">{dupeCount}</span> bookmarks
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Auto-fix:</span>
          <button
            type="button"
            onClick={selectOldest}
            className="rounded-md border border-input px-3 py-1.5 text-xs hover:bg-muted transition-colors"
          >
            Keep Oldest
          </button>
          <button
            type="button"
            onClick={selectNewest}
            className="rounded-md border border-input px-3 py-1.5 text-xs hover:bg-muted transition-colors"
          >
            Keep Newest
          </button>
          <button
            type="button"
            onClick={handleRemove}
            disabled={toDelete.size === 0 || isPending}
            className="rounded-md bg-destructive text-destructive-foreground px-3 py-1.5 text-xs font-medium hover:bg-destructive/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPending ? "Removing…" : `Remove Selected (${toDelete.size})`}
          </button>
        </div>
      </div>

      {/* Groups */}
      <div className="space-y-4">
        {data.groups.map((group) => (
          <div key={group.urlNormalized} className="rounded-lg border">
            <div className="border-b px-4 py-2 bg-muted/40">
              <p className="text-xs font-mono text-muted-foreground truncate">
                {group.urlNormalized}
              </p>
            </div>
            <ul className="divide-y divide-border">
              {group.bookmarks.map((bm) => {
                const isMarked = toDelete.has(bm.id);
                return (
                  <li
                    key={bm.id}
                    className={`flex items-start gap-3 p-3 transition-colors ${
                      isMarked ? "opacity-50 bg-destructive/5" : "hover:bg-muted/30"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isMarked}
                      onChange={() => toggleBookmark(bm.id)}
                      aria-label={`Mark "${bm.title}" for deletion`}
                      className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-destructive"
                    />
                    {bm.favicon ? (
                      <Image
                        src={bm.favicon}
                        alt=""
                        width={16}
                        height={16}
                        className="mt-0.5 rounded-sm shrink-0"
                        unoptimized
                      />
                    ) : (
                      <div className="mt-0.5 h-4 w-4 rounded-sm bg-muted shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <a
                        href={bm.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-medium hover:underline line-clamp-1 flex items-center gap-1"
                      >
                        {bm.title}
                        <ExternalLink className="h-3 w-3 shrink-0 opacity-50" />
                      </a>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span
                          className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground"
                          style={
                            bm.account.color
                              ? { backgroundColor: bm.account.color + "33", color: bm.account.color }
                              : undefined
                          }
                        >
                          {bm.account.label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          Added {formatDate(bm.addDate)}
                        </span>
                        {bm.folder && (
                          <span className="text-xs text-muted-foreground">
                            / {bm.folder}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
