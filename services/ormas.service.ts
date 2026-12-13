import { connectMongoDB } from '@/lib/mongodb';
import { Ormas } from '@/models/Ormas';
import { User } from '@/models/User';
import { BIDANG_KEGIATAN, KATEGORI_ORMAS } from '@/lib/ormas-master-data';

const JUMLAH_PROVINSI_INDONESIA = 38;
const JUMLAH_KABUPATEN_KOTA_INDONESIA = 514;
const STATUS_PUSAT_REGEX = /^\s*Pusat\s*$/i;
const STATUS_CABANG_REGEX = /^\s*Cabang\s*$/i;

function normalizedStatusExpression() {
  return {
    $toLower: {
      $trim: { input: { $ifNull: ['$statusKepengurusan', ''] } },
    },
  };
}

export type OrmasInput = {
  namaOrmas: string; kategoriOrmas: typeof KATEGORI_ORMAS[number]; nomorSkt: string; periode?: string; statusKepengurusan: ''|'Pusat'|'Cabang'; ketua: string; sekretaris?: string;
  bendahara?: string; jumlahAnggota?: number; alamat: string; nomorTelepon?: string; bidangKegiatan: string; detailKegiatan?: string;
  tingkat: 'Nasional'|'Provinsi'|'Kabupaten/Kota'; provinsi: string; kabupatenKota?: string;
};

function mapDoc(doc: any) {
  const x = doc.toObject ? doc.toObject() : doc;
  const id = String(x._id);
  return {
    _id: id,
    ID: x.legacyId || id,
    legacyId: x.legacyId || null,
    namaOrmas: x.namaOrmas,
    kategoriOrmas: x.kategoriOrmas || 'None',
    nomorSkt: x.nomorSkt,
    periode: x.periode,
    statusKepengurusan: x.statusKepengurusan,
    ketua: x.ketua,
    sekretaris: x.sekretaris,
    bendahara: x.bendahara,
    jumlahAnggota: x.jumlahAnggota,
    alamat: x.alamat,
    nomorTelepon: x.nomorTelepon,
    bidangKegiatan: x.bidangKegiatan,
    detailKegiatan: x.detailKegiatan,
    tingkat: x.tingkat,
    provinsi: x.provinsi,
    kabupatenKota: x.kabupatenKota,
    tanggalInput: x.tanggalInput,
    tanggalUpdate: x.tanggalUpdate,
    userInput: x.userInput,
    userUpdate: x.userUpdate,
    statusData: x.statusData,
    deletedAt: x.deletedAt,
  };
}

function buildFilter(params: Record<string, string | undefined>) {
  const filter: Record<string, any> = { statusData: { $ne: 'Deleted' } };
  const { search, provinsi, kabupaten, tingkat, status, kategori, bidang } = params;
  if (search) {
    const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { namaOrmas: rx }, { nomorSkt: rx }, { ketua: rx }, { provinsi: rx }, { kabupatenKota: rx },
    ];
  }
  if (provinsi) filter.provinsi = provinsi;
  if (kabupaten) filter.kabupatenKota = kabupaten;
  if (tingkat) filter.tingkat = tingkat;
  if (status === 'None') {
    filter.$nor = [
      { statusKepengurusan: STATUS_PUSAT_REGEX },
      { statusKepengurusan: STATUS_CABANG_REGEX },
    ];
  } else if (status === 'Pusat') {
    filter.statusKepengurusan = STATUS_PUSAT_REGEX;
  } else if (status === 'Cabang') {
    filter.statusKepengurusan = STATUS_CABANG_REGEX;
  } else if (status) {
    filter.statusKepengurusan = status;
  }
  if (kategori === 'None') {
    filter.kategoriOrmas = { $nin: KATEGORI_ORMAS.filter((value) => value !== 'None') };
  } else if (kategori) {
    filter.kategoriOrmas = kategori;
  }
  if (bidang) {
    if (bidang === 'None') {
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { bidangKegiatan: /^\s*$/ },
            { bidangKegiatan: /^\s*none\s*$/i },
            { bidangKegiatan: null },
            { bidangKegiatan: { $exists: false } },
          ],
        },
      ];
    } else {
      const escapedBidang = bidang.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.bidangKegiatan = new RegExp(`(^|[,;|\\n]\\s*)${escapedBidang}(\\s*[,;|\\n]|$)`);
    }
  }
  return filter;
}

export async function listOrmas(params: {page?:number; pageSize?:number; search?:string; provinsi?:string; kabupaten?:string; tingkat?:string; status?:string; kategori?:string; bidang?:string}) {
  await connectMongoDB();
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = Math.min(100, Math.max(10, Number(params.pageSize) || 20));
  const filter = buildFilter(params as unknown as Record<string, string | undefined>);
  const [total, docs] = await Promise.all([
    Ormas.countDocuments(filter),
    Ormas.find(filter).sort({ tanggalUpdate: -1, createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean<any>(),
  ]);
  return { data: docs.map(mapDoc), total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function getOrmas(id: string) {
  await connectMongoDB();
  let doc: any = null;
  if (/^[a-f\d]{24}$/i.test(id)) {
    doc = await Ormas.findOne({ _id: id, statusData: { $ne: 'Deleted' } }).lean<any>();
  } else {
    doc = await Ormas.findOne({ legacyId: id, statusData: { $ne: 'Deleted' } }).lean<any>();
  }
  return doc ? mapDoc(doc) : null;
}

export async function createOrmas(input: OrmasInput, username: string) {
  await connectMongoDB();
  const now = new Date();
  const doc = await Ormas.create({ ...input, jumlahAnggota: Number(input.jumlahAnggota || 0), tanggalInput: now, tanggalUpdate: now, userInput: username, userUpdate: username, statusData: 'Aktif' });
  return mapDoc(doc);
}

export async function updateOrmas(id: string, input: OrmasInput, username: string) {
  await connectMongoDB();
  const query: any = /^[a-f\d]{24}$/i.test(id) ? { _id: id, statusData: { $ne: 'Deleted' } } : { legacyId: id, statusData: { $ne: 'Deleted' } };
  const doc = await Ormas.findOneAndUpdate(query, { ...input, jumlahAnggota: Number(input.jumlahAnggota || 0), tanggalUpdate: new Date(), userUpdate: username }, { new: true }).lean<any>();
  return doc ? mapDoc(doc) : null;
}

export async function softDeleteOrmas(id: string, username: string) {
  await connectMongoDB();
  const query: any = /^[a-f\d]{24}$/i.test(id) ? { _id: id, statusData: { $ne: 'Deleted' } } : { legacyId: id, statusData: { $ne: 'Deleted' } };
  const doc = await Ormas.findOneAndUpdate(query, { statusData: 'Deleted', deletedAt: new Date(), tanggalUpdate: new Date(), userUpdate: username }, { new: true }).lean<any>();
  return doc ? { id: String(doc._id), legacyId: doc.legacyId || null } : null;
}

export async function exportOrmas(params: Record<string, string>) {
  await connectMongoDB();
  const docs = await Ormas.find(buildFilter(params)).sort({ tanggalUpdate: -1 }).lean<any>();
  return docs.map(mapDoc);
}

export async function getDashboardStats() {
  await connectMongoDB();
  const filter = { statusData: { $ne: 'Deleted' } };
  const [summary] = await Ormas.aggregate([
    { $match: filter },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        pusat: {
          $sum: {
            $cond: [{ $eq: [normalizedStatusExpression(), 'pusat'] }, 1, 0],
          },
        },
        cabang: {
          $sum: {
            $cond: [{ $eq: [normalizedStatusExpression(), 'cabang'] }, 1, 0],
          },
        },
        nasional: { $sum: { $cond: [{ $eq: ['$tingkat', 'Nasional'] }, 1, 0] } },
        bidangKegiatanTerisi: {
          $sum: {
            $cond: [
              {
                $ne: [
                  { $trim: { input: { $ifNull: ['$bidangKegiatan', ''] } } },
                  '',
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);
  const latest = await Ormas.findOne(filter, { tanggalUpdate: 1, createdAt: 1 }).sort({ tanggalUpdate: -1, createdAt: -1 }).lean<any>();
  const [byProvinsi, byBidang, byTingkat, byWilayah, byKategoriOrmas, jumlahProvinsi, jumlahKabupatenKota] = await Promise.all([
    Ormas.aggregate([{ $match: { ...filter, provinsi: { $ne: '' } } }, { $group: { _id: '$provinsi', jumlah: { $sum: 1 } } }, { $sort: { jumlah: -1 } }]),
    Ormas.aggregate([{ $match: { ...filter, bidangKegiatan: { $ne: '' } } }, { $group: { _id: '$bidangKegiatan', jumlah: { $sum: 1 } } }, { $sort: { jumlah: -1 } }]),
    Ormas.aggregate([{ $match: filter }, { $group: { _id: '$tingkat', jumlah: { $sum: 1 } } }, { $sort: { jumlah: -1 } }]),
    Ormas.aggregate([{ $match: { ...filter, provinsi: { $ne: '' } } }, { $group: { _id: { provinsi: '$provinsi', kabupatenKota: '$kabupatenKota' }, jumlah: { $sum: 1 } } }]),
    Ormas.aggregate([{ $match: filter }, { $group: { _id: { $cond: [{ $in: ['$kategoriOrmas', KATEGORI_ORMAS] }, '$kategoriOrmas', 'None'] }, jumlah: { $sum: 1 } } }]),
    Ormas.distinct('provinsi', { ...filter, tingkat: 'Provinsi', provinsi: { $ne: '' } }),
    Ormas.aggregate([{ $match: { ...filter, tingkat: 'Kabupaten/Kota', provinsi: { $ne: '' }, kabupatenKota: { $ne: '' } } }, { $group: { _id: { provinsi: '$provinsi', kabupatenKota: '$kabupatenKota' } } }]),
  ]);
  const provinsi: Record<string, number> = {}; byProvinsi.forEach((x: any) => { provinsi[x._id] = x.jumlah; });
  const bidang: Record<string, number> = {}; byBidang.forEach((x: any) => { bidang[x._id] = x.jumlah; });
  const tingkat: Record<string, number> = {}; byTingkat.forEach((x: any) => { tingkat[x._id] = x.jumlah; });
  const kategoriOrmas = Object.fromEntries(KATEGORI_ORMAS.map((kategori) => [kategori, 0])) as Record<typeof KATEGORI_ORMAS[number], number>;
  byKategoriOrmas.forEach((x: any) => { kategoriOrmas[x._id as typeof KATEGORI_ORMAS[number]] = x.jumlah; });
  const wilayah: Record<string, { total:number; kabupaten:Record<string,number> }> = {};
  byWilayah.forEach((x: any) => { const p = x._id.provinsi; const k = x._id.kabupatenKota; wilayah[p] ??= { total: 0, kabupaten: {} }; wilayah[p].total += x.jumlah; if (k) wilayah[p].kabupaten[k] = (wilayah[p].kabupaten[k] || 0) + x.jumlah; });
  const bidangKegiatanTerisi = summary?.bidangKegiatanTerisi || 0;
  return { total: summary?.total || 0, pusat: summary?.pusat || 0, cabang: summary?.cabang || 0, nasional: summary?.nasional || 0, provinsi, bidang, tingkat, kategoriOrmas, wilayah, bidangKegiatan: { terisi: bidangKegiatanTerisi, kosong: Math.max(0, (summary?.total || 0) - bidangKegiatanTerisi) }, jumlahDaerah: { provinsi: jumlahProvinsi.length, kabupatenKota: jumlahKabupatenKota.length }, lastUpdated: latest?.tanggalUpdate || latest?.createdAt || null };
}

export async function getBidangStats(provinsi = '', kabupaten = '') {
  await connectMongoDB();
  const filter: any = { statusData: { $ne: 'Deleted' }, bidangKegiatan: { $ne: '' } };
  if (provinsi) filter.provinsi = provinsi;
  if (kabupaten) filter.kabupatenKota = kabupaten;
  const rows = await Ormas.find(filter, { bidangKegiatan: 1, _id: 0 }).lean();
  const counts = new Map<string, number>();
  for (const row of rows) {
    const rawBidang = String(row.bidangKegiatan).trim();
    const bidangDalamOrmas = new Set(
      (BIDANG_KEGIATAN.includes(rawBidang as typeof BIDANG_KEGIATAN[number])
        ? [rawBidang]
        : rawBidang.includes('|')
          ? rawBidang.split('|')
          : rawBidang.split(/[,;\n]+/)
      )
        .map((bidang) => bidang.trim())
        .filter(Boolean),
    );
    for (const bidang of bidangDalamOrmas) counts.set(bidang, (counts.get(bidang) || 0) + 1);
  }
  const stats = [
    ...BIDANG_KEGIATAN.map((bidang) => ({ bidang, jumlah: counts.get(bidang) || 0 })),
    ...[...counts.entries()]
      .filter(([bidang]) => !BIDANG_KEGIATAN.includes(bidang as typeof BIDANG_KEGIATAN[number]))
      .map(([bidang, jumlah]) => ({ bidang, jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah),
  ];
  const total = stats.reduce((sum, item) => sum + item.jumlah, 0);
  return stats.map((item) => ({ ...item, persentase: total ? Number((item.jumlah / total * 100).toFixed(2)) : 0 }));
}

export async function getLaporanBidang(params: {page?:number;pageSize?:number;provinsi?:string;kabupaten?:string}) {
  const stats = await getBidangStats(params.provinsi || '', params.kabupaten || '');
  const page = await listOrmas({ page: params.page, pageSize: params.pageSize, provinsi: params.provinsi, kabupaten: params.kabupaten });
  await connectMongoDB();
  const base: any = { statusData: { $ne: 'Deleted' } };
  if (params.provinsi) base.provinsi = params.provinsi;
  if (params.kabupaten) base.kabupatenKota = params.kabupaten;
  const [p, k] = await Promise.all([
    Ormas.distinct('provinsi', { ...base, tingkat: 'Provinsi', provinsi: { ...(base.provinsi ? { $eq: base.provinsi } : {}), $ne: '' } }),
    Ormas.distinct('kabupatenKota', { ...base, tingkat: 'Kabupaten/Kota', kabupatenKota: { ...(base.kabupatenKota ? { $eq: base.kabupatenKota } : {}), $ne: '' } }),
  ]);
  return {
    ...page,
    stats,
    totalProvinsi: p.length,
    totalKabupaten: k.length,
    jumlahProvinsiIndonesia: JUMLAH_PROVINSI_INDONESIA,
    jumlahKabupatenKotaIndonesia: JUMLAH_KABUPATEN_KOTA_INDONESIA,
    persentaseProvinsi: Number((p.length / JUMLAH_PROVINSI_INDONESIA * 100).toFixed(2)),
    persentaseKabupaten: Number((k.length / JUMLAH_KABUPATEN_KOTA_INDONESIA * 100).toFixed(2)),
  };
}

export async function getWilayahRecap() {
  await connectMongoDB();
  const rows = await Ormas.aggregate([
    { $match: { statusData: { $ne: 'Deleted' }, provinsi: { $ne: '' } } },
    {
      $group: {
        _id: { provinsi: '$provinsi', kabupatenKota: '$kabupatenKota', tingkat: '$tingkat' },
        jumlah: { $sum: 1 },
      },
    },
  ]);
  const recap = new Map<string, { total: number; jumlahProvinsi: number; jumlahKabupatenKota: number; kabupaten: Map<string, number> }>();
  for (const row of rows) {
    const provinsi = String(row._id.provinsi);
    const current = recap.get(provinsi) || { total: 0, jumlahProvinsi: 0, jumlahKabupatenKota: 0, kabupaten: new Map<string, number>() };
    current.total += row.jumlah;
    if (row._id.tingkat === 'Provinsi') {
      current.jumlahProvinsi += row.jumlah;
    } else if (row._id.tingkat === 'Kabupaten/Kota') {
      current.jumlahKabupatenKota += row.jumlah;
      if (row._id.kabupatenKota) current.kabupaten.set(String(row._id.kabupatenKota), row.jumlah);
    }
    recap.set(provinsi, current);
  }
  return [...recap.entries()]
    .map(([provinsi, value]) => ({
      provinsi,
      total: value.total,
      jumlahProvinsi: value.jumlahProvinsi,
      jumlahKabupatenKota: value.jumlahKabupatenKota,
      kabupaten: [...value.kabupaten.entries()]
        .map(([nama, jumlah]) => ({ nama, jumlah }))
        .sort((a, b) => Number(b.jumlah) - Number(a.jumlah)),
    }))
    .sort((a, b) => b.total - a.total);
}

export async function getIncompleteOrmasRecap() {
  await connectMongoDB();

  type IncompleteOrmasRow = {
    _id: { provinsi: string; kabupatenKota: string };
    totalOrmas: number;
    ormasBelumLengkap: number;
    kategoriKosong: number;
    statusKepengurusanKosong: number;
    bidangKegiatanKosong: number;
  };
  type DistrictRecap = Omit<IncompleteOrmasRow, "_id"> & {
    kabupatenKota: string;
  };

  const [recap, jumlahProvinsi, jumlahKabupatenKota] = await Promise.all([
    Ormas.aggregate([
      { $match: { statusData: { $ne: 'Deleted' } } },
      {
        $project: {
          provinsi: {
            $let: {
              vars: { value: { $trim: { input: { $ifNull: ['$provinsi', ''] } } } },
              in: { $cond: [{ $eq: ['$$value', ''] }, 'Belum diketahui', '$$value'] },
            },
          },
          kabupatenKota: {
            $let: {
              vars: { value: { $trim: { input: { $ifNull: ['$kabupatenKota', ''] } } } },
              in: { $cond: [{ $eq: ['$$value', ''] }, 'Tidak diisi / tingkat provinsi', '$$value'] },
            },
          },
          kategori: { $trim: { input: { $ifNull: ['$kategoriOrmas', ''] } } },
          statusLower: normalizedStatusExpression(),
          bidangTerisi: {
            $ne: [{ $trim: { input: { $ifNull: ['$bidangKegiatan', ''] } } }, ''],
          },
        },
      },
      {
        $project: {
          provinsi: 1,
          kabupatenKota: 1,
          kategori: 1,
          statusLower: 1,
          bidangTerisi: 1,
          kategoriKosong: {
            $not: [{
              $in: ['$kategori', ['Perkumpulan', 'Yayasan', 'Tidak Berbadan Hukum', 'Tidak diketahui/Tidak Terdaftar']],
            }],
          },
          statusKepengurusanKosong: {
            $not: [{ $in: ['$statusLower', ['pusat', 'cabang']] }],
          },
          bidangKegiatanKosong: { $not: ['$bidangTerisi'] },
        },
      },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                totalOrmas: { $sum: 1 },
                pusat: { $sum: { $cond: [{ $eq: ['$statusLower', 'pusat'] }, 1, 0] } },
                cabang: { $sum: { $cond: [{ $eq: ['$statusLower', 'cabang'] }, 1, 0] } },
                statusKepengurusanKosong: { $sum: { $cond: ['$statusKepengurusanKosong', 1, 0] } },
                perkumpulan: { $sum: { $cond: [{ $eq: ['$kategori', 'Perkumpulan'] }, 1, 0] } },
                yayasan: { $sum: { $cond: [{ $eq: ['$kategori', 'Yayasan'] }, 1, 0] } },
                tidakBerbadanHukum: { $sum: { $cond: [{ $eq: ['$kategori', 'Tidak Berbadan Hukum'] }, 1, 0] } },
                tidakDiketahui: { $sum: { $cond: [{ $eq: ['$kategori', 'Tidak diketahui/Tidak Terdaftar'] }, 1, 0] } },
                bidangKegiatanTerisi: { $sum: { $cond: ['$bidangTerisi', 1, 0] } },
              },
            },
          ],
          regions: [
            {
              $group: {
                _id: { provinsi: '$provinsi', kabupatenKota: '$kabupatenKota' },
                totalOrmas: { $sum: 1 },
                kategoriKosong: { $sum: { $cond: ['$kategoriKosong', 1, 0] } },
                statusKepengurusanKosong: { $sum: { $cond: ['$statusKepengurusanKosong', 1, 0] } },
                bidangKegiatanKosong: { $sum: { $cond: ['$bidangKegiatanKosong', 1, 0] } },
                ormasBelumLengkap: {
                  $sum: {
                    $cond: [
                      { $or: ['$kategoriKosong', '$statusKepengurusanKosong', '$bidangKegiatanKosong'] },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
            { $sort: { '_id.provinsi': 1, '_id.kabupatenKota': 1 } },
          ],
        },
      },
    ]),
    Ormas.distinct('provinsi', {
      statusData: { $ne: 'Deleted' },
      tingkat: 'Provinsi',
      provinsi: { $ne: '' },
    }),
    Ormas.aggregate([
      {
        $match: {
          statusData: { $ne: 'Deleted' },
          tingkat: 'Kabupaten/Kota',
          provinsi: { $ne: '' },
          kabupatenKota: { $ne: '' },
        },
      },
      { $group: { _id: { provinsi: '$provinsi', kabupatenKota: '$kabupatenKota' } } },
    ]),
  ]);
  const summary = recap[0]?.summary[0] || {
    totalOrmas: 0,
    pusat: 0,
    cabang: 0,
    statusKepengurusanKosong: 0,
    perkumpulan: 0,
    yayasan: 0,
    tidakBerbadanHukum: 0,
    tidakDiketahui: 0,
    bidangKegiatanTerisi: 0,
  };
  const rows = recap[0]?.regions as IncompleteOrmasRow[] | undefined || [];

  const provinces = new Map<string, {
    provinsi: string;
    totalOrmas: number;
    ormasBelumLengkap: number;
    kategoriKosong: number;
    statusKepengurusanKosong: number;
    bidangKegiatanKosong: number;
    kabupaten: DistrictRecap[];
  }>();
  const totals = {
    ormasBelumLengkap: 0,
    kategoriKosong: 0,
    statusKepengurusanKosong: 0,
    bidangKegiatanKosong: 0,
  };

  for (const row of rows) {
    const provinsi = String(row._id.provinsi);
    let province = provinces.get(provinsi);
    if (!province) {
      province = {
        provinsi,
        totalOrmas: 0,
        ormasBelumLengkap: 0,
        kategoriKosong: 0,
        statusKepengurusanKosong: 0,
        bidangKegiatanKosong: 0,
        kabupaten: [],
      };
      provinces.set(provinsi, province);
    }

    const kabupaten = {
      kabupatenKota: String(row._id.kabupatenKota),
      totalOrmas: row.totalOrmas,
      ormasBelumLengkap: row.ormasBelumLengkap,
      kategoriKosong: row.kategoriKosong,
      statusKepengurusanKosong: row.statusKepengurusanKosong,
      bidangKegiatanKosong: row.bidangKegiatanKosong,
    };
    province.kabupaten.push(kabupaten);
    province.totalOrmas += kabupaten.totalOrmas;
    province.ormasBelumLengkap += kabupaten.ormasBelumLengkap;
    province.kategoriKosong += kabupaten.kategoriKosong;
    province.statusKepengurusanKosong += kabupaten.statusKepengurusanKosong;
    province.bidangKegiatanKosong += kabupaten.bidangKegiatanKosong;

    totals.ormasBelumLengkap += kabupaten.ormasBelumLengkap;
    totals.kategoriKosong += kabupaten.kategoriKosong;
    totals.statusKepengurusanKosong += kabupaten.statusKepengurusanKosong;
    totals.bidangKegiatanKosong += kabupaten.bidangKegiatanKosong;
  }

  const data = [...provinces.values()];
  return {
    stats: {
      totalOrmas: summary.totalOrmas,
      totalDaerah: jumlahProvinsi.length + jumlahKabupatenKota.length,
      pusat: summary.pusat,
      cabang: summary.cabang,
      tingkatBelumTerinput: summary.statusKepengurusanKosong,
      perkumpulan: summary.perkumpulan,
      yayasan: summary.yayasan,
      tidakBerbadanHukum: summary.tidakBerbadanHukum,
      tidakDiketahui: summary.tidakDiketahui,
      kategoriBelumTerinput: Math.max(
        0,
        summary.totalOrmas - summary.perkumpulan - summary.yayasan - summary.tidakBerbadanHukum - summary.tidakDiketahui,
      ),
      bidangKegiatanTerisi: summary.bidangKegiatanTerisi,
      bidangKegiatanBelumTerinput: Math.max(0, summary.totalOrmas - summary.bidangKegiatanTerisi),
    },
    totals,
    data,
  };
}

export async function getUserWorkRecap() {
  await connectMongoDB();

  const rows = await Ormas.aggregate([
    { $match: { statusData: { $ne: 'Deleted' } } },
    {
      $project: {
        username: {
          $let: {
            vars: {
              updatedBy: { $trim: { input: { $ifNull: ['$userUpdate', ''] } } },
              createdBy: { $trim: { input: { $ifNull: ['$userInput', ''] } } },
            },
            in: {
              $cond: [
                { $ne: ['$$updatedBy', ''] },
                '$$updatedBy',
                '$$createdBy',
              ],
            },
          },
        },
        provinsi: {
          $let: {
            vars: { value: { $trim: { input: { $ifNull: ['$provinsi', ''] } } } },
            in: { $cond: [{ $eq: ['$$value', ''] }, 'Belum diketahui', '$$value'] },
          },
        },
        kabupatenKota: {
          $let: {
            vars: { value: { $trim: { input: { $ifNull: ['$kabupatenKota', ''] } } } },
            in: { $cond: [{ $eq: ['$$value', ''] }, 'Tidak diisi / tingkat provinsi', '$$value'] },
          },
        },
        kategori: { $trim: { input: { $ifNull: ['$kategoriOrmas', ''] } } },
        status: { $trim: { input: { $ifNull: ['$statusKepengurusan', ''] } } },
        bidang: { $trim: { input: { $ifNull: ['$bidangKegiatan', ''] } } },
      },
    },
    { $match: { username: { $ne: '' } } },
    {
      $group: {
        _id: {
          username: '$username',
          provinsi: '$provinsi',
          kabupatenKota: '$kabupatenKota',
        },
        totalOrmas: { $sum: 1 },
        selesai: {
          $sum: {
            $cond: [
              {
                $and: [
                  {
                    $in: [
                      '$kategori',
                      ['Perkumpulan', 'Yayasan', 'Tidak Berbadan Hukum', 'Tidak diketahui/Tidak Terdaftar'],
                    ],
                  },
                  { $ne: ['$status', ''] },
                  { $ne: ['$bidang', ''] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
    { $sort: { '_id.username': 1, '_id.provinsi': 1, '_id.kabupatenKota': 1 } },
  ]);

  const usernames = [...new Set(rows.map((row: any) => row._id.username))];
  const users = await User.find(
    { username: { $in: usernames } },
    { username: 1, name: 1, _id: 0 },
  ).lean();
  const namesByUsername = new Map(users.map((user) => [user.username, user.name]));
  const recap = new Map<string, {
    username: string;
    name: string;
    totalOrmas: number;
    selesai: number;
    daerah: {
      provinsi: string;
      kabupatenKota: string;
      totalOrmas: number;
      selesai: number;
      lengkap: boolean;
    }[];
  }>();

  for (const row of rows) {
    const username = row._id.username as string;
    let user = recap.get(username);
    if (!user) {
      user = {
        username,
        name: namesByUsername.get(username) || username,
        totalOrmas: 0,
        selesai: 0,
        daerah: [],
      };
      recap.set(username, user);
    }

    user.totalOrmas += row.totalOrmas;
    user.selesai += row.selesai;
    user.daerah.push({
      provinsi: row._id.provinsi,
      kabupatenKota: row._id.kabupatenKota,
      totalOrmas: row.totalOrmas,
      selesai: row.selesai,
      lengkap: row.totalOrmas === row.selesai,
    });
  }

  return [...recap.values()];
}
