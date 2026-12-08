import { redirect } from "next/navigation";
import UserWorkRecapClient from "@/components/laporan/UserWorkRecapClient";
import { hasRole, requireSession } from "@/lib/auth";

export default async function UserWorkRecapPage() {
  const session = await requireSession();
  if (!hasRole(session, ["Administrator"])) redirect("/dashboard");

  return <UserWorkRecapClient />;
}
