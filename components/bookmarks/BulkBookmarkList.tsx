"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Folder, Trash2, X } from "lucide-react";
import { TrackedLink } from "./TrackedLink";

interface BulkBookmark {
  id: string;
  url: string;
  title: string;
  folder: string | null;
  favicon: string | null;
  summary: string | null;
  aiTags: string[];
  aiCategory: string | null;
  isDead: boolean;
  addDate: string;
  clickCount: number;
  account: { label: string; color: string | null };
}

interface Props {
  bookmarks: BulkBookmark[];
}

export function BulkBookmarkList({ bookmarks }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState(false);

  const toggle = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === bookmarks.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(bookmarks.map(b => b.id)));
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Delete ${selected.size} bookmark(s)?`)) return;
    setIsDeleting(true);
    await Promise.all(
      [...selected].map(id =>
        fetch(`/api/bookmarks/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deletedAt: new Date().toISOString() }),
        })
      )
    );
    setSelected(new Set());
    setIsDeleting(false);
    router.refresh();
  };

  if (bookmarks.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground text-sm">
        No bookmarks found. Install the extension and sync your bookmarks.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {selected.size > 0 && (
        <div className="flex items-center gap-3 p-3 rounded-lg bg-muted border border-border sticky top-0 z-10">
          <input
            type="checkbox"
            checked={selected.size === bookmarks.length}
            onChange={toggleAll}
            className="h-4 w-4 rounded"
          />
          <span className="text-sm font-medium">{selected.size} selected</span>
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="flex items-center gap-1.5 px-3 py-1 text-sm bg-destructive text-destructive-foreground rounded hover:bg-destructive/90 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {isDeleting ? "Deleting…" : "Delete"}
          </button>
          <button
            onClick={() => setSelected(new Set())}
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground ml-auto"
          >
            <X className="h-3.5 w-3.5" /> Clear
          </button>
        </div>
      )}

      {bookmarks.map((bm) => (
        <div
          key={bm.id}
          className={`flex items-start gap-3 p-3 rounded-lg border border-border bg-card hover:bg-muted/30 transition-colors ${selected.has(bm.id) ? "ring-1 ring-primary" : ""}`}
        >
          <input
            type="checkbox"
            checked={selected.has(bm.id)}
            onChange={() => toggle(bm.id)}
            className="mt-1 h-4 w-4 rounded shrink-0"
          />
          <div className="mt-0.5 shrink-0">
            {bm.favicon ? (
              <Image src={bm.favicon} alt="" width={16} height={16} className="rounded-sm" unoptimized />
            ) : (
              <div className="h-4 w-4 rounded-sm bg-muted" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <TrackedLink id={bm.id} url={bm.url} className="text-sm font-medium hover:text-primary truncate flex items-center gap-1">
                {bm.title}
                <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
              </TrackedLink>
              {bm.isDead && <Badge variant="destructive" className="text-xs py-0 h-4">dead</Badge>}
            </div>
            {bm.summary && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{bm.summary}</p>}
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              <Badge variant="outline" className="text-xs py-0 h-4" style={{ borderColor: bm.account.color ?? "#7c3aed", color: bm.account.color ?? "#7c3aed" }}>
                {bm.account.label}
              </Badge>
              {bm.folder && (
                <span className="flex items-center gap-0.5 text-xs text-muted-foreground">
                  <Folder className="h-3 w-3" />
                  {bm.folder.split("/").filter(Boolean).join(" › ")}
                </span>
              )}
              {bm.aiCategory && <Badge variant="secondary" className="text-xs py-0 h-4">{bm.aiCategory}</Badge>}
              {bm.aiTags.filter(t => t !== "__read_later__").slice(0, 3).map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs py-0 h-4 text-muted-foreground">{tag}</Badge>
              ))}
            </div>
          </div>
          <span className="text-xs text-muted-foreground shrink-0">
            {new Date(bm.addDate).toLocaleDateString()}
          </span>
        </div>
      ))}
    </div>
  );
}
