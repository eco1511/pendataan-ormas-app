"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { AlertTriangle, MapPinned, RefreshCw } from "lucide-react";
import Link from "next/link";
import { KATEGORI_ORMAS } from "@/lib/ormas-master-data";

type IncompleteCounts = {
  ormasBelumLengkap: number;
  kategoriKosong: number;
  statusKepengurusanKosong: number;
  bidangKegiatanKosong: number;
};

type IncompleteProvince = IncompleteCounts & {
  totalOrmas: number;
  provinsi: string;
  kabupaten: (IncompleteCounts & { totalOrmas: number; kabupatenKota: string })[];
};

type IncompleteStats = {
  totalOrmas: number;
  totalDaerah: number;
  pusat: number;
  cabang: number;
  tingkatBelumTerinput: number;
  perkumpulan: number;
  yayasan: number;
  tidakBerbadanHukum: number;
  tidakDiketahui: number;
  kategoriBelumTerinput: number;
  bidangKegiatanTerisi: number;
  bidangKegiatanBelumTerinput: number;
};

type IncompleteRecap = {
  stats: IncompleteStats;
  totals: IncompleteCounts;
  data: IncompleteProvince[];
};

type OrmasCompletenessRow = {
  _id: string;
  namaOrmas: string;
  kategoriOrmas?: string;
  statusKepengurusan?: string;
  bidangKegiatan?: string;
  provinsi?: string;
  kabupatenKota?: string;
};

const formatNumber = (value: number) =>
  new Intl.NumberFormat("id-ID").format(value);
const formatPercentage = (value: number, total: number) =>
  `${total ? ((value / total) * 100).toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) : "0,00"}%`;

function isOrmasComplete(ormas: OrmasCompletenessRow) {
  const category = String(ormas.kategoriOrmas ?? "").trim();
  const status = String(ormas.statusKepengurusan ?? "")
    .trim()
    .toLowerCase();
  const bidang = String(ormas.bidangKegiatan ?? "").trim();

  return (
    KATEGORI_ORMAS.some((value) => value !== "None" && value === category) &&
    (status === "pusat" || status === "cabang") &&
    bidang !== ""
  );
}

export default function IncompleteOrmasReportClient() {
  const [recap, setRecap] = useState<IncompleteRecap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ormasRows, setOrmasRows] = useState<OrmasCompletenessRow[]>([]);
  const [ormasLoading, setOrmasLoading] = useState(true);
  const [ormasError, setOrmasError] = useState("");
  const [ormasPage, setOrmasPage] = useState(1);
  const [ormasTotal, setOrmasTotal] = useState(0);
  const [ormasTotalPages, setOrmasTotalPages] = useState(0);
  const [ormasSearch, setOrmasSearch] = useState("");
  const [ormasRefreshKey, setOrmasRefreshKey] = useState(0);

  const fetchRecap = useCallback(async () => {
    const response = await fetch("/api/laporan/data-tidak-lengkap", {
      cache: "no-store",
    });
    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Gagal memuat rekap data.");
    }

    return result as IncompleteRecap;
  }, []);

  useEffect(() => {
    let active = true;

    fetchRecap()
      .then((result) => {
        if (active) setRecap(result);
      })
      .catch((cause) => {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : "Gagal memuat rekap data.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchRecap]);

  useEffect(() => {
    let active = true;
    const timeout = setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          page: String(ormasPage),
          pageSize: "20",
          search: ormasSearch,
        });
        const response = await fetch(`/api/ormas?${params}`);
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Gagal memuat data Ormas.");
        }

        if (active) {
          setOrmasRows(result.data || []);
          setOrmasTotal(result.total || 0);
          setOrmasTotalPages(result.totalPages || 0);
        }
      } catch (cause) {
        if (active) {
          setOrmasError(
            cause instanceof Error ? cause.message : "Gagal memuat data Ormas.",
          );
        }
      } finally {
        if (active) setOrmasLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [ormasPage, ormasRefreshKey, ormasSearch]);

  async function load() {
    setLoading(true);
    setError("");

    try {
      setRecap(await fetchRecap());
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Gagal memuat rekap data.",
      );
    } finally {
      setLoading(false);
    }
  }

  function refreshAll() {
    void load();
    setOrmasLoading(true);
    setOrmasError("");
    setOrmasRefreshKey((key) => key + 1);
  }

  function changeOrmasPage(page: number) {
    setOrmasPage(page);
    setOrmasLoading(true);
    setOrmasError("");
  }

  const totals = recap?.totals;
  const stats = recap?.stats;
  const estimatedComplete =
    stats && totals
      ? Math.max(stats.totalOrmas - totals.ormasBelumLengkap, 0)
      : null;
  const completenessPercentage =
    stats && estimatedComplete !== null && stats.totalOrmas > 0
      ? (estimatedComplete / stats.totalOrmas) * 100
      : 0;

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-blue-950 p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-200">
              <AlertTriangle size={17} />
              Pemantauan kelengkapan data
            </div>
            <h1 className="text-2xl font-bold">Data Ormas Belum Lengkap</h1>
            <p className="mt-2 max-w-3xl text-sm text-blue-100">
              Rekap Ormas dengan kategori, status kepengurusan, atau bidang
              kegiatan yang kosong. Kategori “None” dihitung sebagai kategori
              belum terisi.
            </p>
          </div>
          <button
            onClick={refreshAll}
            disabled={loading || ormasLoading}
            className="flex items-center gap-2 rounded-xl border border-blue-700 bg-blue-900 px-4 py-2 text-sm font-medium hover:bg-blue-800 disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={loading || ormasLoading ? "animate-spin" : ""}
            />
            Perbarui data
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <SummaryMetric
            label="Total Ormas"
            value={stats?.totalOrmas ?? null}
            loading={loading}
          />
          <SummaryMetric
            label="Total daerah"
            value={stats?.totalDaerah ?? null}
            loading={loading}
          />
          <SummaryMetric
            label="Ormas belum lengkap"
            value={totals?.ormasBelumLengkap ?? null}
            loading={loading}
            valueClassName="text-red-500"
          />
          <SummaryMetric
            label="Ormas lengkap (estimasi)"
            value={estimatedComplete}
            loading={loading}
            valueClassName="text-emerald-700"
          />
        </div>
        <div className="mt-5 border-t border-slate-100 pt-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-semibold text-slate-900">
                Persentase kelengkapan keseluruhan
              </h2>
              <div className="mt-2 text-2xl font-bold text-emerald-700">
                {loading
                  ? "..."
                  : formatPercentage(estimatedComplete ?? 0, stats?.totalOrmas ?? 0)}
              </div>
            </div>
            <span className="pb-1 text-sm text-slate-500">Target 100%</span>
          </div>
          <div
            className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label="Persentase kelengkapan keseluruhan"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={loading ? 0 : completenessPercentage}
          >
            <div
              className="h-full rounded-full bg-emerald-600 transition-[width]"
              style={{ width: `${completenessPercentage}%` }}
            />
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <SummaryGroup title="Berdasarkan Tingkat Ormas">
          <StatLine label="Ormas Tingkat Pusat" value={stats?.pusat} total={stats?.totalOrmas} loading={loading} />
          <StatLine label="Ormas Tingkat Cabang" value={stats?.cabang} total={stats?.totalOrmas} loading={loading} />
          <StatLine label="Belum Terinput" value={stats?.tingkatBelumTerinput} total={stats?.totalOrmas} loading={loading} />
        </SummaryGroup>
        <SummaryGroup title="Berdasarkan Jenis Ormas">
          <StatLine label="Perkumpulan" value={stats?.perkumpulan} total={stats?.totalOrmas} loading={loading} />
          <StatLine label="Yayasan" value={stats?.yayasan} total={stats?.totalOrmas} loading={loading} />
          <StatLine label="Ormas Tidak Berbadan Hukum" value={stats?.tidakBerbadanHukum} total={stats?.totalOrmas} loading={loading} />
          <StatLine label="Tidak diketahui/Tidak Terdaftar" value={stats?.tidakDiketahui} total={stats?.totalOrmas} loading={loading} />
          <StatLine label="Belum Terinput" value={stats?.kategoriBelumTerinput} total={stats?.totalOrmas} loading={loading} />
        </SummaryGroup>
        <SummaryGroup title="Berdasarkan Bidang Kegiatan">
          <StatLine label="Bidang Kegiatan Terisi" value={stats?.bidangKegiatanTerisi} total={stats?.totalOrmas} loading={loading} />
          <StatLine label="Belum Terinput" value={stats?.bidangKegiatanBelumTerinput} total={stats?.totalOrmas} loading={loading} />
        </SummaryGroup>
      </section>

      <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="border-b px-5 py-4">
          <h2 className="flex items-center gap-2 font-bold text-slate-900">
            <MapPinned size={18} className="text-blue-700" />
            Rekap per Provinsi dan Kabupaten/Kota
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Ormas belum lengkap dihitung satu kali jika kategori, status
            kepengurusan, atau bidang kegiatan belum terisi.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3 text-left">
                  Provinsi / Kabupaten/Kota
                </th>
                <th className="px-4 py-3 text-right">Total Ormas</th>
                <th className="px-4 py-3 text-right">Kategori kosong</th>
                <th className="px-4 py-3 text-right">Status kosong</th>
                <th className="px-5 py-3 text-right">Bidang kosong</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Memuat rekap...
                  </td>
                </tr>
              ) : recap?.data.length ? (
                recap.data.map((province) => (
                  <Fragment key={province.provinsi}>
                    <tr className={`border-t font-semibold ${province.ormasBelumLengkap === 0 ? "bg-emerald-50 text-emerald-900" : "bg-blue-50 text-slate-900"}`}>
                      <td className="px-5 py-3">
                        {province.provinsi}
                        {province.ormasBelumLengkap === 0 && <CompletenessBadge />}
                      </td>
                      <CountCell value={province.totalOrmas} />
                      <CountCell value={province.kategoriKosong} />
                      <CountCell value={province.statusKepengurusanKosong} />
                      <CountCell value={province.bidangKegiatanKosong} />
                    </tr>
                    {province.kabupaten.map((district) => (
                      <tr
                        key={`${province.provinsi}-${district.kabupatenKota}`}
                        className={`border-t ${district.ormasBelumLengkap === 0 ? "bg-emerald-50/70 text-emerald-900" : "text-slate-700"}`}
                      >
                        <td className="px-5 py-2.5 pl-10">
                          {district.kabupatenKota}
                          {district.ormasBelumLengkap === 0 && <CompletenessBadge />}
                        </td>
                        <CountCell value={district.totalOrmas} />
                        <CountCell value={district.kategoriKosong} />
                        <CountCell value={district.statusKepengurusanKosong} />
                        <CountCell value={district.bidangKegiatanKosong} />
                      </tr>
                    ))}
                  </Fragment>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Belum ada data Ormas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="font-bold text-slate-900">Kelengkapan per Ormas</h2>
            <p className="mt-1 text-sm text-slate-500">
              Baris hijau menandakan data Ormas tersebut sudah lengkap.
            </p>
          </div>
          <input
            type="search"
            value={ormasSearch}
            onChange={(event) => {
              setOrmasSearch(event.target.value);
              setOrmasPage(1);
              setOrmasLoading(true);
              setOrmasError("");
            }}
            placeholder="Cari nama, nomor SKT, atau wilayah"
            aria-label="Cari data Ormas"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm sm:w-80"
          />
        </div>
        {ormasError && (
          <div className="border-b border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700">
            {ormasError}
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3 text-left">Nama Ormas</th>
                <th className="px-4 py-3 text-left">Wilayah</th>
                <th className="px-4 py-3 text-left">Kategori</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Bidang Kegiatan</th>
                <th className="px-5 py-3 text-left">Kelengkapan</th>
              </tr>
            </thead>
            <tbody aria-busy={ormasLoading}>
              {ormasLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Memuat data Ormas...
                  </td>
                </tr>
              ) : ormasRows.length ? (
                ormasRows.map((ormas) => {
                  const complete = isOrmasComplete(ormas);
                  return (
                    <tr
                      key={ormas._id}
                      className={`border-t ${
                        complete
                          ? "bg-emerald-50 text-emerald-900"
                          : "text-slate-700"
                      }`}
                    >
                      <td className="px-5 py-3 font-medium">
                        <Link
                          href={`/dashboard/data-ormas/${ormas._id}`}
                          className="hover:underline"
                        >
                          {ormas.namaOrmas || "Tanpa nama"}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        {[ormas.kabupatenKota, ormas.provinsi]
                          .filter(Boolean)
                          .join(", ") || "-"}
                      </td>
                      <td className="px-4 py-3">
                        {ormas.kategoriOrmas || "None"}
                      </td>
                      <td className="px-4 py-3">
                        {ormas.statusKepengurusan || "-"}
                      </td>
                      <td className="px-4 py-3">
                        {ormas.bidangKegiatan || "-"}
                      </td>
                      <td className="px-5 py-3">
                        {complete ? (
                          <CompletenessBadge />
                        ) : (
                          <span className="text-slate-500">Belum lengkap</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Tidak ada data Ormas yang cocok.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-sm text-slate-600">
          <span>
            Menampilkan{" "}
            {ormasTotal ? (ormasPage - 1) * 20 + 1 : 0}–
            {Math.min(ormasPage * 20, ormasTotal)} dari{" "}
            {formatNumber(ormasTotal)} Ormas
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => changeOrmasPage(ormasPage - 1)}
              disabled={ormasLoading || ormasPage <= 1}
              className="rounded-lg border px-3 py-1.5 disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <span>
              Halaman {ormasPage}/{Math.max(ormasTotalPages, 1)}
            </span>
            <button
              onClick={() => changeOrmasPage(ormasPage + 1)}
              disabled={
                ormasLoading ||
                ormasPage >= Math.max(ormasTotalPages, 1)
              }
              className="rounded-lg border px-3 py-1.5 disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function SummaryMetric({
  label,
  value,
  loading,
  valueClassName = "text-slate-900",
}: {
  label: string;
  value: number | null;
  loading: boolean;
  valueClassName?: string;
}) {
  return (
    <div>
      <div className="text-sm text-slate-500">{label}</div>
      <div className={`mt-2 text-2xl font-bold ${valueClassName}`}>
        {loading ? "..." : value === null ? "—" : formatNumber(value)}
      </div>
    </div>
  );
}

function SummaryGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="mb-3 font-bold text-slate-900">{title}</h2>
      <div className="divide-y divide-slate-100">{children}</div>
    </div>
  );
}

function StatLine({
  label,
  value,
  total,
  loading,
}: {
  label: string;
  value: number | undefined;
  total: number | undefined;
  loading: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5 text-sm">
      <span className="text-slate-600">{label}</span>
      <span className="shrink-0 text-right font-semibold tabular-nums text-slate-900">
        {loading || value === undefined || total === undefined
          ? "..."
          : `${formatNumber(value)} (${formatPercentage(value, total)})`}
      </span>
    </div>
  );
}

function CompletenessBadge() {
  return (
    <span className="ml-2 inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
      Lengkap
    </span>
  );
}

function CountCell({ value }: { value: number }) {
  return (
    <td className="px-4 py-2.5 text-right tabular-nums">
      {formatNumber(value)}
    </td>
  );
}
