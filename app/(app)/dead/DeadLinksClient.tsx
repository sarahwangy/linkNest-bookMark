"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ExternalLink, Trash2 } from "lucide-react";

export type DeadBookmark = {
  id: string;
  url: string;
  title: string | null;
  favicon: string | null;
  httpStatus: number | null;
  lastCheckedAt: Date | string | null;
  account: { label: string; color: string | null };
};

type Props = {
  initialDead: DeadBookmark[];
  totalBookmarks: number;
};

export default function DeadLinksClient({ initialDead, totalBookmarks }: Props) {
  const router = useRouter();
  const [dead, setDead] = useState<DeadBookmark[]>(initialDead);
  const [isChecking, setIsChecking] = useState(false);
  const [progress, setProgress] = useState(0);
  const [total, setTotal] = useState(totalBookmarks);
  const [deadCount, setDeadCount] = useState(0);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Set<string>>(new Set());

  async function runCheck() {
    setIsChecking(true);
    setProgress(0);
    setDeadCount(0);
    setDone(false);
    setError(null);

    try {
      const res = await fetch("/api/dead-check", { method: "POST" });
      if (!res.ok) {
        setError(`Failed to start check (${res.status})`);
        setIsChecking(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        setError("No response stream");
        setIsChecking(false);
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done: streamDone, value } = await reader.read();
        if (streamDone) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const json = JSON.parse(line.slice(6)) as {
              checked?: number;
              total?: number;
              dead?: number;
              done?: boolean;
              error?: string;
            };

            if (json.error) {
              setError(json.error);
              break;
            }
            if (json.checked !== undefined) setProgress(json.checked);
            if (json.total !== undefined) setTotal(json.total);
            if (json.dead !== undefined) setDeadCount(json.dead);

            if (json.done) {
              setDone(true);
              setIsChecking(false);
              router.refresh();
            }
          } catch {
            // ignore parse errors
          }
        }
      }
    } catch (err) {
      setError(String(err));
      setIsChecking(false);
    }
  }

  async function remove(id: string) {
    setRemoving((prev) => new Set(prev).add(id));
    try {
      const res = await fetch(`/api/bookmarks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        setDead((prev) => prev.filter((b) => b.id !== id));
      }
    } finally {
      setRemoving((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  const pct = total > 0 ? Math.round((progress / total) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Header & action */}
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {dead.length} dead link{dead.length !== 1 ? "s" : ""} found
          {totalBookmarks > 0 ? ` out of ${totalBookmarks} bookmarks` : ""}
          .
        </p>
        <button
          onClick={runCheck}
          disabled={isChecking}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {isChecking ? "Checking…" : "Run Dead Link Check"}
        </button>
      </div>

      {/* Progress */}
      {isChecking && (
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">
            Checking {progress}/{total}… {deadCount} dead so far
          </p>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {done && !isChecking && (
        <p className="text-sm text-green-600 dark:text-green-400">
          Check complete — {deadCount} dead link{deadCount !== 1 ? "s" : ""} found.
        </p>
      )}

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      {/* Dead bookmarks list */}
      {dead.length === 0 && !isChecking ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          No dead links found. Run a check to scan your bookmarks.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-md border">
          {dead.map((b) => (
            <li key={b.id} className="flex items-start gap-3 p-3">
              {/* Favicon */}
              <div className="mt-0.5 shrink-0">
                {b.favicon ? (
                  <Image
                    src={b.favicon}
                    alt=""
                    width={16}
                    height={16}
                    className="h-4 w-4 rounded-sm object-contain"
                    unoptimized
                  />
                ) : (
                  <div className="h-4 w-4 rounded-sm bg-muted" />
                )}
              </div>

              {/* Content */}
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-sm font-medium line-through text-muted-foreground truncate">
                  {b.title ?? b.url}
                </p>
                <a
                  href={b.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:underline truncate max-w-full"
                >
                  <ExternalLink className="h-3 w-3 shrink-0" />
                  <span className="truncate">{b.url}</span>
                </a>
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {/* HTTP status badge */}
                  {b.httpStatus != null ? (
                    <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-xs font-mono text-destructive">
                      {b.httpStatus}
                    </span>
                  ) : (
                    <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-xs text-destructive">
                      unreachable
                    </span>
                  )}
                  {/* Account badge */}
                  <span
                    className="rounded px-1.5 py-0.5 text-xs font-medium text-white"
                    style={{ backgroundColor: b.account.color ?? "#6b7280" }}
                  >
                    {b.account.label}
                  </span>
                </div>
              </div>

              {/* Remove button */}
              <button
                onClick={() => remove(b.id)}
                disabled={removing.has(b.id)}
                title="Remove bookmark"
                className="shrink-0 rounded p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
