"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Users } from "lucide-react";

type UserWorkRecap = {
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
};

const formatNumber = (value: number) =>
  new Intl.NumberFormat("id-ID").format(value);

export default function UserWorkRecapClient() {
  const [users, setUsers] = useState<UserWorkRecap[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/laporan/rekap-pengguna", {
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || "Gagal memuat rekap pengguna.");
    }
    return result.data as UserWorkRecap[];
  }, []);

  useEffect(() => {
    let active = true;

    load()
      .then((result) => {
        if (active) {
          setUsers(result);
          setError("");
        }
      })
      .catch((cause) => {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : "Gagal memuat rekap pengguna.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [load]);

  async function refresh() {
    setLoading(true);
    setError("");

    try {
      setUsers(await load());
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Gagal memuat rekap pengguna.",
      );
    } finally {
      setLoading(false);
    }
  }

  const totalOrmas = users.reduce((total, user) => total + user.totalOrmas, 0);
  const totalSelesai = users.reduce((total, user) => total + user.selesai, 0);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <Summary label="Pengguna Mengerjakan" value={users.length} />
        <Summary label="Ormas Dikerjakan" value={totalOrmas} />
        <Summary label="Ormas Selesai" value={totalSelesai} />
      </div>

      <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="font-bold">Rekap Pekerjaan Pengguna</h2>
            <p className="mt-1 text-xs text-gray-500">
              Hijau berarti semua Ormas yang dikerjakan pengguna di daerah itu
              sudah lengkap. Pengguna dihitung dari User Update, atau User Input
              jika belum pernah diperbarui.
            </p>
          </div>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            aria-label="Muat ulang rekap pengguna"
            className="rounded-lg border p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          </button>
        </div>

        {error && (
          <p role="alert" className="m-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">Memuat rekap...</div>
        ) : !users.length ? (
          <div className="p-10 text-center text-sm text-gray-500">
            Belum ada Ormas yang tercatat dikerjakan pengguna.
          </div>
        ) : (
          <div className="divide-y">
            {users.map((user) => (
              <article key={user.username} className="p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="rounded-xl bg-blue-50 p-2 text-blue-700">
                      <Users size={18} />
                    </span>
                    <div>
                      <h3 className="font-semibold">{user.name}</h3>
                      <p className="text-xs text-gray-500">@{user.username}</p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600">
                    Selesai{" "}
                    <strong className="text-gray-900">
                      {formatNumber(user.selesai)} / {formatNumber(user.totalOrmas)}
                    </strong>{" "}
                    Ormas
                  </p>
                </div>

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {user.daerah.map((daerah) => (
                    <div
                      key={`${daerah.provinsi}-${daerah.kabupatenKota}`}
                      className={`rounded-xl border p-4 ${
                        daerah.lengkap
                          ? "border-emerald-200 bg-emerald-50"
                          : "border-gray-200 bg-gray-50"
                      }`}
                    >
                      <div className="font-medium text-gray-900">
                        {daerah.kabupatenKota}
                      </div>
                      <div className="text-sm text-gray-600">{daerah.provinsi}</div>
                      <div
                        className={`mt-3 text-sm font-semibold ${
                          daerah.lengkap ? "text-emerald-700" : "text-gray-700"
                        }`}
                      >
                        {formatNumber(daerah.selesai)} / {formatNumber(daerah.totalOrmas)} selesai
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="mt-1 text-2xl font-bold">{formatNumber(value)}</div>
    </div>
  );
}
