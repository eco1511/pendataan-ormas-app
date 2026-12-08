import DashboardClient from '@/components/dashboard/DashboardClient';
import { requireMenuEnabled } from "@/services/menu-settings.service";

export default async function DashboardPage() {
  await requireMenuEnabled("dashboard");
  return <DashboardClient />;
}
