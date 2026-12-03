"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search } from "lucide-react";

type ActivityLogRow = {
  id: string;
  waktu: string;
  username: string;
  aktivitas: string;
  namaOrmas: string;
  provinsi: string;
  kabupatenKota: string;
  keterangan: string;
};

type Pagination = {
  page: number;
  total: number;
  totalPages: number;
};

export default function LogsClient() {
  const [data, setData] = useState<ActivityLogRow[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    total: 0,
    totalPages: 0,
  });
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/log-aktivitas?${new URLSearchParams({
          page: String(page),
          search: query,
        })}`,
      );
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal memuat log aktivitas.");
      }

      setData(result.data || []);
      setPagination(result);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Gagal memuat log aktivitas.",
      );
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    const timeout = setTimeout(() => load(1), 300);
    return () => clearTimeout(timeout);
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 text-gray-400" size={18} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full rounded-xl border py-2.5 pl-10 pr-3"
              placeholder="Cari log (Username, Aktivitas, Keterangan)..."
            />
          </div>
          <button
            onClick={() => load(pagination.page)}
            disabled={loading}
            className="rounded-xl border px-4 disabled:opacity-60"
            aria-label="Perbarui log aktivitas"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {[
                  "Waktu",
                  "Username",
                  "Aktivitas",
                  "Nama Ormas",
                  "Provinsi",
                  "Kabupaten/Kota",
                  "Keterangan",
                ].map((label) => (
                  <th key={label} className="px-5 py-3 text-left">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-gray-400">
                    Memuat...
                  </td>
                </tr>
              ) : data.length ? (
                data.map((log) => (
                  <tr key={log.id} className="border-t hover:bg-gray-50">
                    <td className="whitespace-nowrap px-5 py-3 text-xs">
                      {new Date(log.waktu).toLocaleString("id-ID")}
                    </td>
                    <td className="px-5 py-3 font-medium">{log.username}</td>
                    <td className="px-5 py-3">
                      <span className="rounded-full bg-gray-100 px-2 py-1 text-xs">
                        {log.aktivitas}
                      </span>
                    </td>
                    <td className="px-5 py-3">{log.namaOrmas}</td>
                    <td className="px-5 py-3">{log.provinsi}</td>
                    <td className="px-5 py-3">{log.kabupatenKota}</td>
                    <td className="px-5 py-3">{log.keterangan}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-gray-400">
                    Tidak ada log
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t bg-gray-50 px-5 py-3 text-sm">
          <span>{pagination.total} data</span>
          <div className="flex items-center gap-2">
            <button
              disabled={pagination.page <= 1 || loading}
              onClick={() => load(pagination.page - 1)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-40"
            >
              ‹
            </button>
            <span>
              Hal {pagination.page}/{pagination.totalPages || 1}
            </span>
            <button
              disabled={
                pagination.page >= pagination.totalPages || loading
              }
              onClick={() => load(pagination.page + 1)}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-40"
            >
              ›
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
