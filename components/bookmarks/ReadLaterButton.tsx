"use client";
import { useState } from "react";
import { BookOpen } from "lucide-react";

interface Props {
  bookmarkId: string;
  initial: boolean;
}

export function ReadLaterButton({ bookmarkId, initial }: Props) {
  const [active, setActive] = useState(initial);
  const [loading, setLoading] = useState(false);

  const toggle = async () => {
    setLoading(true);
    const res = await fetch(`/api/bookmarks/${bookmarkId}/read-later`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setActive(data.readLater);
    }
    setLoading(false);
  };

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md border transition-colors ${
        active
          ? "bg-primary text-primary-foreground border-primary"
          : "border-border hover:bg-muted text-muted-foreground"
      }`}
    >
      <BookOpen className="h-4 w-4" />
      {active ? "In Reading List" : "Save for Later"}
    </button>
  );
}
