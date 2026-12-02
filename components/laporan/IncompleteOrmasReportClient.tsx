"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { AlertTriangle, MapPinned, RefreshCw } from "lucide-react";

type IncompleteCounts = {
  ormasBelumLengkap: number;
  kategoriKosong: number;
  statusKepengurusanKosong: number;
  bidangKegiatanKosong: number;
};

type IncompleteProvince = IncompleteCounts & {
  provinsi: string;
  kabupaten: (IncompleteCounts & { kabupatenKota: string })[];
};

type IncompleteRecap = {
  totals: IncompleteCounts;
  data: IncompleteProvince[];
};

const formatNumber = (value: number) =>
  new Intl.NumberFormat("id-ID").format(value);

export default function IncompleteOrmasReportClient() {
  const [recap, setRecap] = useState<IncompleteRecap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  const totals = recap?.totals;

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
            onClick={() => void load()}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-blue-700 bg-blue-900 px-4 py-2 text-sm font-medium hover:bg-blue-800 disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Perbarui data
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Ormas belum lengkap"
          value={totals?.ormasBelumLengkap ?? null}
          loading={loading}
          highlighted
        />
        <SummaryCard
          label="Kategori kosong / None"
          value={totals?.kategoriKosong ?? null}
          loading={loading}
        />
        <SummaryCard
          label="Status kepengurusan kosong"
          value={totals?.statusKepengurusanKosong ?? null}
          loading={loading}
        />
        <SummaryCard
          label="Bidang kegiatan kosong"
          value={totals?.bidangKegiatanKosong ?? null}
          loading={loading}
        />
      </section>

      <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="border-b px-5 py-4">
          <h2 className="flex items-center gap-2 font-bold text-slate-900">
            <MapPinned size={18} className="text-blue-700" />
            Rekap per Provinsi dan Kabupaten/Kota
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Hitungan dapat tumpang tindih karena satu Ormas bisa memiliki lebih
            dari satu kolom kosong.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3 text-left">
                  Provinsi / Kabupaten/Kota
                </th>
                <th className="px-4 py-3 text-right">Ormas belum lengkap</th>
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
                    <tr className="border-t bg-blue-50 font-semibold text-slate-900">
                      <td className="px-5 py-3">{province.provinsi}</td>
                      <CountCell value={province.ormasBelumLengkap} />
                      <CountCell value={province.kategoriKosong} />
                      <CountCell value={province.statusKepengurusanKosong} />
                      <CountCell value={province.bidangKegiatanKosong} />
                    </tr>
                    {province.kabupaten.map((district) => (
                      <tr
                        key={`${province.provinsi}-${district.kabupatenKota}`}
                        className="border-t text-slate-700"
                      >
                        <td className="px-5 py-2.5 pl-10">
                          {district.kabupatenKota}
                        </td>
                        <CountCell value={district.ormasBelumLengkap} />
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
                    Tidak ada data Ormas dengan kolom tersebut yang kosong.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  loading,
  highlighted = false,
}: {
  label: string;
  value: number | null;
  loading: boolean;
  highlighted?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 shadow-sm ${
        highlighted
          ? "border-amber-200 bg-amber-50"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-2 text-2xl font-bold text-slate-900">
        {loading ? "..." : value === null ? "—" : formatNumber(value)}
      </div>
    </div>
  );
}

function CountCell({ value }: { value: number }) {
  return (
    <td className="px-4 py-2.5 text-right tabular-nums">
      {formatNumber(value)}
    </td>
  );
}
