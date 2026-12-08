import BidangReportClient from "@/components/laporan/BidangReportClient";
import { requireMenuEnabled } from "@/services/menu-settings.service";

export default async function Page() {
  await requireMenuEnabled("laporan-bidang");
  return <BidangReportClient />;
}
