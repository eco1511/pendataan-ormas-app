import { requireSession } from "@/lib/auth";
import DashboardShell from "@/components/layout/DashboardShell";
import { getDisabledMenuIds } from "@/services/menu-settings.service";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireSession();
  const disabledMenuIds = await getDisabledMenuIds();
  return (
    <DashboardShell disabledMenuIds={disabledMenuIds}>
      {children}
    </DashboardShell>
  );
}
