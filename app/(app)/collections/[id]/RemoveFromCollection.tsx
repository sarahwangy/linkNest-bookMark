"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

export function RemoveFromCollection({ collectionId, bookmarkId }: { collectionId: string; bookmarkId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const remove = async () => {
    setLoading(true);
    await fetch(`/api/collections/${collectionId}/bookmarks`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookmarkId }),
    });
    router.refresh();
  };

  return (
    <button onClick={remove} disabled={loading} className="p-1 text-muted-foreground hover:text-destructive transition-colors">
      <Trash2 className="h-4 w-4" />
    </button>
  );
}
