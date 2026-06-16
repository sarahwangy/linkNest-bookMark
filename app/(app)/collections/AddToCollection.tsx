"use client";
import { useState, useEffect } from "react";
import { FolderPlus, Check, ChevronDown } from "lucide-react";

interface CollectionOption {
  id: string;
  name: string;
  emoji: string | null;
  inCollection: boolean;
}

export function AddToCollection({ bookmarkId }: { bookmarkId: string }) {
  const [open, setOpen] = useState(false);
  const [collections, setCollections] = useState<CollectionOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch("/api/collections").then(r => r.json()).then(data => {
      setCollections((data.collections ?? []).map((c: { id: string; name: string; emoji: string | null }) => ({
        id: c.id, name: c.name, emoji: c.emoji,
        inCollection: false,
      })));
    });
  }, [open]);

  const toggle = async (collectionId: string, inCollection: boolean) => {
    setLoading(true);
    await fetch(`/api/collections/${collectionId}/bookmarks`, {
      method: inCollection ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookmarkId }),
    });
    setCollections(prev => prev.map(c => c.id === collectionId ? { ...c, inCollection: !inCollection } : c));
    setLoading(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-border rounded-md hover:bg-muted"
      >
        <FolderPlus className="h-4 w-4" />
        Add to Collection
        <ChevronDown className="h-3.5 w-3.5" />
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 w-56 rounded-md border border-border bg-popover shadow-md z-20 p-1">
          {collections.length === 0 ? (
            <p className="text-xs text-muted-foreground px-2 py-1.5">No collections yet</p>
          ) : (
            collections.map(col => (
              <button
                key={col.id}
                onClick={() => toggle(col.id, col.inCollection)}
                disabled={loading}
                className="flex items-center gap-2 w-full px-2 py-1.5 text-sm hover:bg-muted rounded text-left"
              >
                <span>{col.emoji ?? "📁"}</span>
                <span className="flex-1 truncate">{col.name}</span>
                {col.inCollection && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
