import { redirect } from "next/navigation";
import { hasRole, requireSession } from "@/lib/auth";
import MenuSettingsClient from "@/components/layout/MenuSettingsClient";

export default async function MenuSettingsPage() {
  const session = await requireSession();
  if (!hasRole(session, ["Administrator"])) redirect("/dashboard");

  return <MenuSettingsClient />;
}
