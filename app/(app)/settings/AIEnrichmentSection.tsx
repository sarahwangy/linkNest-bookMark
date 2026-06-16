"use client";

import { useEffect, useState } from "react";

interface ProgressEvent {
  processed: number;
  total: number;
  current?: string;
  done?: boolean;
}

export function AIEnrichmentSection() {
  const [pending, setPending] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<ProgressEvent | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    fetch("/api/enrich?count=true")
      .then((r) => r.json())
      .then((data: { pending: number }) => setPending(data.pending))
      .catch(() => setPending(null));
  }, [done]);

  async function runEnrichment() {
    setRunning(true);
    setDone(false);
    setProgress(null);

    const response = await fetch("/api/enrich");
    if (!response.body) {
      setRunning(false);
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done: streamDone, value } = await reader.read();
      if (streamDone) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data: ")) continue;
        try {
          const event = JSON.parse(trimmed.slice(6)) as ProgressEvent;
          setProgress(event);
          if (event.done) {
            setDone(true);
          }
        } catch {
          // ignore malformed lines
        }
      }
    }

    setRunning(false);
  }

  const pct =
    progress && progress.total > 0
      ? Math.round((progress.processed / progress.total) * 100)
      : 0;

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-semibold">AI Enrichment</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Automatically classify and generate embeddings for your bookmarks
          using Claude + OpenAI.
        </p>
      </div>

      <div className="rounded-md border border-border bg-card p-4 space-y-3">
        {pending !== null && !running && !done && (
          <p className="text-sm text-muted-foreground">
            {pending === 0
              ? "All bookmarks are already enriched."
              : `${pending} bookmark${pending === 1 ? "" : "s"} pending enrichment.`}
          </p>
        )}

        {running && progress && (
          <div className="space-y-2">
            <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
              <div
                className="bg-primary h-2 rounded-full transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Processing {progress.processed}/{progress.total}
              {progress.current ? ` — ${progress.current}` : ""}
              {"…"}
            </p>
          </div>
        )}

        {done && progress && (
          <p className="text-sm text-green-600 dark:text-green-400 font-medium">
            ✓ Done! Processed {progress.processed} bookmark
            {progress.processed === 1 ? "" : "s"}.
          </p>
        )}

        <button
          onClick={runEnrichment}
          disabled={running || pending === 0}
          className="inline-flex items-center rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {running ? "Running…" : "Run Enrichment"}
        </button>
      </div>
    </section>
  );
}
