import { z } from 'zod';
import { BIDANG_KEGIATAN, KATEGORI_ORMAS } from '@/lib/ormas-master-data';

function splitBidangKegiatan(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return [];
  if (BIDANG_KEGIATAN.includes(trimmed as typeof BIDANG_KEGIATAN[number])) {
    return [trimmed];
  }
  const separator = trimmed.includes('|') ? /\|+/ : /[;,\n]+/;
  return trimmed.split(separator).map((bidang) => bidang.trim()).filter(Boolean);
}

const bidangKegiatanSchema = z.string().trim().refine(
  (value) => splitBidangKegiatan(value).length <= 3,
  'Bidang Kegiatan maksimal 3 pilihan.',
);

export const ormasSchema = z.object({
  namaOrmas: z.string().trim().min(1, 'Nama Ormas wajib diisi.'),
  kategoriOrmas: z.enum(KATEGORI_ORMAS),
  nomorSkt: z.string().trim().min(1, 'Nomor SKT/BH wajib diisi.'),
  periode: z.string().trim().optional().default(''),
  statusKepengurusan: z.enum(['', 'Pusat', 'Cabang']).default(''),
  ketua: z.string().trim().min(1, 'Ketua wajib diisi.'),
  sekretaris: z.string().trim().optional().default(''),
  bendahara: z.string().trim().optional().default(''),
  jumlahAnggota: z.coerce.number().int().min(0).default(0),
  alamat: z.string().trim().min(1, 'Alamat wajib diisi.'),
  nomorTelepon: z.string().trim().optional().default(''),
  bidangKegiatan: bidangKegiatanSchema.min(1, 'Bidang Kegiatan wajib diisi.'),
  detailKegiatan: z.string().trim().optional().default(''),
  tingkat: z.enum(['Nasional', 'Provinsi', 'Kabupaten/Kota']),
  provinsi: z.string().trim().min(1, 'Provinsi wajib diisi.'),
  kabupatenKota: z.string().trim().optional().default(''),
});

export const ormasUpdateSchema = ormasSchema.extend({
  namaOrmas: z.string().trim(),
  nomorSkt: z.string().trim(),
  ketua: z.string().trim(),
  alamat: z.string().trim(),
  bidangKegiatan: bidangKegiatanSchema,
  provinsi: z.string().trim(),
});

export const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(100).default(20),
  search: z.string().trim().optional().default(''),
  provinsi: z.string().trim().optional().default(''),
  kabupaten: z.string().trim().optional().default(''),
  tingkat: z.string().trim().optional().default(''),
  status: z.string().trim().optional().default(''),
  kategori: z.string().trim().optional().default(''),
  bidang: z.string().trim().optional().default(''),
});
