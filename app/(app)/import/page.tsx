import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ImportClient } from "./ImportClient";

export default async function ImportPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return <ImportClient />;
}
