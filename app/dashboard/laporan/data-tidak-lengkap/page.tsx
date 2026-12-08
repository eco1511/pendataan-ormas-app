import IncompleteOrmasReportClient from "@/components/laporan/IncompleteOrmasReportClient";
import { requireMenuEnabled } from "@/services/menu-settings.service";

export default async function IncompleteOrmasReportPage() {
  await requireMenuEnabled("data-tidak-lengkap");
  return <IncompleteOrmasReportClient />;
}
