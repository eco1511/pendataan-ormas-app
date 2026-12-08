export const DISABLEABLE_MENUS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "data-ormas", label: "Semua Data" },
  { id: "laporan-bidang", label: "Laporan Bidang" },
  { id: "daerah-pengirim", label: "Daerah Pengirim Data" },
  { id: "rekap-ormas", label: "Rekap Data Ormas" },
  { id: "data-tidak-lengkap", label: "Data Ormas Belum Lengkap" },
  { id: "pengaturan-akun", label: "Pengaturan Akun" },
] as const;

export type DisableableMenuId = (typeof DISABLEABLE_MENUS)[number]["id"];

export function isDisableableMenuId(value: string): value is DisableableMenuId {
  return DISABLEABLE_MENUS.some((menu) => menu.id === value);
}
