"use client";
import { Download } from "lucide-react";
import { useState } from "react";

export function ExportButton() {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-input rounded-md hover:bg-muted"
      >
        <Download className="h-3.5 w-3.5" />
        Export
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 bg-card border border-border rounded-md shadow-lg z-10 min-w-32">
          <a
            href="/api/export?format=html"
            download
            className="flex items-center px-3 py-2 text-sm hover:bg-muted"
          >
            Chrome HTML
          </a>
          <a
            href="/api/export?format=csv"
            download
            className="flex items-center px-3 py-2 text-sm hover:bg-muted"
          >
            CSV
          </a>
        </div>
      )}
    </div>
  );
}
