import RekapOrmasClient from "@/components/laporan/RekapOrmasClient";
import { requireMenuEnabled } from "@/services/menu-settings.service";

export default async function RekapOrmasPage() {
  await requireMenuEnabled("rekap-ormas");
  return <RekapOrmasClient />;
}