import DaerahPengirimClient from '@/components/laporan/DaerahPengirimClient';
import { requireMenuEnabled } from "@/services/menu-settings.service";

export default async function DaerahPengirimPage() {
  await requireMenuEnabled("daerah-pengirim");
  return <DaerahPengirimClient />;
}
