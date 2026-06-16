import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import DedupeClient from "./DedupeClient";

export default async function DedupePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Deduplicate Bookmarks</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Review and remove duplicate bookmarks that point to the same URL.
        </p>
      </div>
      <DedupeClient />
    </div>
  );
}
