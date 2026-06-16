"use client";

import { useState, useRef, DragEvent, ChangeEvent } from "react";

interface ImportResult {
  imported: number;
  skipped: number;
  total: number;
}

export function ImportClient() {
  const [file, setFile] = useState<File | null>(null);
  const [accountLabel, setAccountLabel] = useState("Chrome Import");
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function estimateCount(f: File): number | null {
    // We can't read the file synchronously here without FileReader,
    // but we surface the estimate after selection via FileReader below.
    return null;
  }

  const [estimatedCount, setEstimatedCount] = useState<number | null>(null);

  function handleFile(f: File) {
    if (!f.name.endsWith(".html") && f.type !== "text/html") {
      setError("Please upload a .html file exported from Chrome.");
      return;
    }
    setFile(f);
    setResult(null);
    setError(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const matches = (text.match(/<A HREF/gi) ?? []).length;
      setEstimatedCount(matches);
    };
    reader.readAsText(f);
  }

  function onInputChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  }

  async function onImport() {
    if (!file) return;
    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("accountLabel", accountLabel);

      const res = await fetch("/api/import", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? `Error ${res.status}`);
      } else {
        setResult(data as ImportResult);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Import Bookmarks</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Upload a Chrome bookmarks export to import your bookmarks.
        </p>
      </div>

      {/* Instructions */}
      <section className="rounded-md border border-border bg-card p-4 space-y-2 text-sm">
        <p className="font-medium">How to export from Chrome:</p>
        <ol className="space-y-1 text-muted-foreground list-decimal list-inside">
          <li>
            Chrome menu (<span className="font-mono">⋮</span>) → Bookmarks →
            Bookmark Manager
          </li>
          <li>
            Click <span className="font-mono">⋮</span> in Bookmark Manager →
            Export bookmarks
          </li>
          <li>Save the .html file, then upload it here</li>
        </ol>
      </section>

      {/* Drop zone */}
      <div
        className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-12 text-center transition-colors cursor-pointer ${
          dragging
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50 hover:bg-muted/40"
        }`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".html,text/html"
          className="sr-only"
          onChange={onInputChange}
        />
        <div className="text-4xl select-none">📂</div>
        {file ? (
          <div className="space-y-1">
            <p className="text-sm font-medium">{file.name}</p>
            {estimatedCount !== null && (
              <p className="text-xs text-muted-foreground">
                ~{estimatedCount.toLocaleString()} bookmarks detected
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Click or drop to replace
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            <p className="text-sm font-medium">
              Drop your Chrome bookmarks.html here
            </p>
            <p className="text-xs text-muted-foreground">
              or click to browse
            </p>
          </div>
        )}
      </div>

      {/* Account label */}
      <div className="space-y-1.5">
        <label
          htmlFor="accountLabel"
          className="text-sm font-medium"
        >
          Account Label
        </label>
        <input
          id="accountLabel"
          type="text"
          value={accountLabel}
          onChange={(e) => setAccountLabel(e.target.value)}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          placeholder="Chrome Import"
        />
        <p className="text-xs text-muted-foreground">
          Bookmarks will be grouped under this account name.
        </p>
      </div>

      {/* Import button */}
      <button
        onClick={onImport}
        disabled={!file || loading}
        className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading && (
          <svg
            className="h-4 w-4 animate-spin"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        )}
        {loading ? "Importing..." : "Import"}
      </button>

      {/* Result */}
      {result && (
        <div className="rounded-md border border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/30 p-4 text-sm text-green-800 dark:text-green-300 space-y-1">
          <p className="font-semibold">Import complete</p>
          <p>
            Imported{" "}
            <span className="font-medium">{result.imported.toLocaleString()}</span>{" "}
            bookmark{result.imported !== 1 ? "s" : ""}, skipped{" "}
            <span className="font-medium">{result.skipped.toLocaleString()}</span>{" "}
            duplicate{result.skipped !== 1 ? "s" : ""} (
            {result.total.toLocaleString()} total in file).
          </p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/30 p-4 text-sm text-red-800 dark:text-red-300">
          <p className="font-semibold">Import failed</p>
          <p>{error}</p>
        </div>
      )}
    </div>
  );
}
