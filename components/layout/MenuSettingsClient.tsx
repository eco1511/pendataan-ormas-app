"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, SlidersHorizontal } from "lucide-react";
import {
  DISABLEABLE_MENUS,
  type DisableableMenuId,
} from "@/lib/menu-settings";

export default function MenuSettingsClient() {
  const router = useRouter();
  const [disabledMenus, setDisabledMenus] = useState<DisableableMenuId[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    fetch("/api/admin/menu-settings", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Gagal memuat pengaturan menu.");
        }
        if (active) setDisabledMenus(result.disabledMenus);
      })
      .catch((cause) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Gagal memuat pengaturan menu.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function toggleMenu(menuId: DisableableMenuId) {
    setDisabledMenus((current) =>
      current.includes(menuId)
        ? current.filter((id) => id !== menuId)
        : [...current, menuId],
    );
    setMessage("");
  }

  async function saveSettings() {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/menu-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disabledMenus }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menyimpan pengaturan menu.");
      }

      setDisabledMenus(result.disabledMenus);
      setMessage(result.message);
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Gagal menyimpan pengaturan menu.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="max-w-3xl rounded-2xl bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-start gap-3 border-b pb-5">
        <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
          <SlidersHorizontal size={22} />
        </div>
        <div>
          <h2 className="text-lg font-bold">Pengaturan Menu</h2>
          <p className="mt-1 text-sm text-slate-500">
            Menu yang dinonaktifkan disembunyikan dari navigasi dan tidak dapat
            dibuka melalui URL langsung. Menu administrator tetap tersedia.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      )}

      <div className="divide-y divide-slate-100">
        {DISABLEABLE_MENUS.map((menu) => (
          <label
            key={menu.id}
            className="flex cursor-pointer items-center justify-between gap-4 py-3"
          >
            <span className="text-sm font-medium text-slate-800">
              {menu.label}
            </span>
            <span className="flex shrink-0 items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={!disabledMenus.includes(menu.id)}
                disabled={loading || saving}
                onChange={() => toggleMenu(menu.id)}
                className="size-4 accent-blue-700"
              />
              {disabledMenus.includes(menu.id) ? "Nonaktif" : "Aktif"}
            </span>
          </label>
        ))}
      </div>

      <button
        type="button"
        onClick={() => void saveSettings()}
        disabled={loading || saving || Boolean(error)}
        className="mt-5 flex items-center gap-2 rounded-xl bg-blue-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-60"
      >
        <Save size={17} />
        {saving ? "Menyimpan..." : "Simpan Pengaturan"}
      </button>
    </section>
  );
}
