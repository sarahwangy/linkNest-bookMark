"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";

export function NewCollectionForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [emoji, setEmoji] = useState("📁");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    await fetch("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), description: description.trim() || undefined, emoji }),
    });
    setLoading(false);
    setOpen(false);
    setName(""); setDescription(""); setEmoji("📁");
    router.refresh();
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90">
        <Plus className="h-4 w-4" /> New Collection
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <Input value={emoji} onChange={e => setEmoji(e.target.value)} className="w-12 text-center" maxLength={2} />
      <Input value={name} onChange={e => setName(e.target.value)} placeholder="Collection name" className="w-44" autoFocus />
      <Input value={description} onChange={e => setDescription(e.target.value)} placeholder="Description (optional)" className="w-48" />
      <button type="submit" disabled={loading || !name.trim()} className="px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50">
        {loading ? "Creating…" : "Create"}
      </button>
      <button type="button" onClick={() => setOpen(false)} className="p-1.5 text-muted-foreground hover:text-foreground">
        <X className="h-4 w-4" />
      </button>
    </form>
  );
}
