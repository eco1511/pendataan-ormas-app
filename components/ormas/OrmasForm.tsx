"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ormasSchema, ormasUpdateSchema } from "@/lib/validations";
import { BIDANG_KEGIATAN } from "@/lib/ormas-master-data";
import { z } from "zod";
export type OrmasFormValues = z.infer<typeof ormasSchema>;
type OrmasFormInput = z.input<typeof ormasSchema>;
export default function OrmasForm({
  initial,
  onSubmit,
  disabled = false,
}: {
  initial?: Partial<OrmasFormValues>;
  onSubmit: (v: OrmasFormValues) => Promise<void>;
  disabled?: boolean;
}) {
  const [provinces, setProvinces] = useState<string[]>([]);
  const [kabs, setKabs] = useState<string[]>([]);
  const [bidang, setBidang] = useState<string[]>([...BIDANG_KEGIATAN]);
  const [bidangError, setBidangError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OrmasFormInput, any, OrmasFormValues>({
    resolver: zodResolver(initial ? ormasUpdateSchema : ormasSchema),
    defaultValues: {
      namaOrmas: "",
      kategoriOrmas: "None",
      nomorSkt: "",
      periode: "",
      statusKepengurusan: "Pusat",
      ketua: "",
      sekretaris: "",
      bendahara: "",
      jumlahAnggota: 0,
      alamat: "",
      nomorTelepon: "",
      bidangKegiatan: "",
      detailKegiatan: "",
      tingkat: "Nasional",
      provinsi: "",
      kabupatenKota: "",
      ...initial,
    },
  });
  const initialValuesKey = JSON.stringify(initial);
  useEffect(() => {
    if (!initial) return;
    reset({
      namaOrmas: "",
      kategoriOrmas: "None",
      nomorSkt: "",
      periode: "",
      statusKepengurusan: "Pusat",
      ketua: "",
      sekretaris: "",
      bendahara: "",
      jumlahAnggota: 0,
      alamat: "",
      nomorTelepon: "",
      bidangKegiatan: "",
      detailKegiatan: "",
      tingkat: "Nasional",
      provinsi: "",
      kabupatenKota: "",
      ...initial,
    });
  }, [initialValuesKey, reset]);
  const prov = watch("provinsi");
  useEffect(() => {
    fetch("/api/provinsi")
      .then((r) => r.json())
      .then((d) => setProvinces(d.data || []));
  }, []);
  useEffect(() => {
    async function loadBidang() {
      try {
        const response = await fetch("/api/bidang-kegiatan");
        const result = await response.json();
        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error(result.message || "Gagal memuat master bidang kegiatan.");
        }
        setBidang(result.data);
      } catch (error) {
        setBidangError(
          error instanceof Error ? error.message : "Gagal memuat master bidang kegiatan.",
        );
      }
    }

    void loadBidang();
  }, []);
  useEffect(() => {
    if (!prov) {
      setKabs([]);
      setValue("kabupatenKota", "");
      return;
    }
    fetch("/api/provinsi/" + encodeURIComponent(prov) + "/kabupaten")
      .then((r) => r.json())
      .then((d) => setKabs(d.data || []));
  }, [prov, setValue]);
  const selectedBidang = (() => {
    const value = watch("bidangKegiatan") || "";
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (bidang.includes(trimmed)) return [trimmed];
    const separator = trimmed.includes("|") ? /\|+/ : /[;,\n]+/;
    return trimmed.split(separator).map((item) => item.trim()).filter(Boolean);
  })();
  const bidangOptions = [...new Set([...bidang, ...selectedBidang])];
  const input = (
    name: keyof OrmasFormValues,
    label: string,
    props: any = {},
  ) => (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      <input
        {...register(name as any)}
        {...props}
        className="w-full rounded-xl border px-3 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
      />
      <FieldError name={name} />
    </div>
  );
  const select = (
    name: keyof OrmasFormValues,
    label: string,
    options: string[],
    props: any = {},
  ) => (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      <select
        {...register(name as any)}
        {...props}
        defaultValue={
          props.defaultValue ??
          (typeof initial?.[name] === "string" ? initial[name] : "")
        }
        className="w-full rounded-xl border bg-white px-3 py-2.5 outline-none focus:border-blue-600"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o || "Pilih"}
          </option>
        ))}
      </select>
      <FieldError name={name} />
    </div>
  );
  const FieldError = ({ name }: { name: keyof OrmasFormValues }) => (
    <>
      {errors[name] && (
        <p className="mt-1 text-xs text-red-600">
          {errors[name]?.message as string}
        </p>
      )}
    </>
  );
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        {input("namaOrmas", `Nama Ormas${initial ? "" : " *"}`)}
        {select("kategoriOrmas", "Kategori Ormas *", [
          "Perkumpulan",
          "Yayasan",
          "Tidak Berbadan Hukum",
          "None",
        ])}
        {input("nomorSkt", `Nomor SKT / Badan Hukum${initial ? "" : " *"}`)}
        <div>
          <label className="mb-1 block text-sm font-medium">
            Bidang Kegiatan{initial ? "" : " *"}
          </label>
          <div className="max-h-52 overflow-y-auto rounded-xl border p-3">
            <div className="grid gap-2 sm:grid-cols-2">
              {bidangOptions.map((option) => {
                const checked = selectedBidang.includes(option);
                return (
                  <label key={option} className="flex items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled || (!checked && selectedBidang.length >= 3)}
                      onChange={(event) => {
                        const next = event.target.checked
                          ? [...selectedBidang, option]
                          : selectedBidang.filter((item) => item !== option);
                        setValue("bidangKegiatan", next.join(" | "), {
                          shouldDirty: true,
                          shouldValidate: true,
                        });
                      }}
                      className="mt-0.5"
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <p className="mt-1 text-xs text-gray-500">Pilih maksimal 3 bidang kegiatan.</p>
          <FieldError name="bidangKegiatan" />
          {bidangError && (
            <p className="mt-1 text-xs text-red-600">{bidangError}</p>
          )}
        </div>
        {input("detailKegiatan", "Detail Kegiatan")}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {select("statusKepengurusan", "Status Kepengurusan *", [
          "Pusat",
          "Cabang",
        ])}
        {input("periode", "Periode Kepengurusan")}
        {input("jumlahAnggota", "Jumlah Anggota", { type: "number", min: 0 })}
        {input("ketua", `Ketua${initial ? "" : " *"}`)}
        {input("sekretaris", "Sekretaris")}
        {input("bendahara", "Bendahara")}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {select("tingkat", "Tingkat *", [
          "Nasional",
          "Provinsi",
          "Kabupaten/Kota",
        ])}
        {select("provinsi", `Provinsi${initial ? "" : " *"}`, ["", ...provinces])}
        {select("kabupatenKota", "Kabupaten/Kota", ["", ...kabs], {
          disabled: !prov,
        })}
      </div>
      <div>
        {
          <label className="mb-1 block text-sm font-medium">
            Alamat Lengkap{initial ? "" : " *"}
          </label>
        }
        <textarea
          {...register("alamat")}
          rows={3}
          className="w-full rounded-xl border px-3 py-2.5"
        />
        <FieldError name="alamat" />
      </div>
      {input("nomorTelepon", "Nomor Telepon / HP")}
      <div className="flex justify-end gap-2 border-t pt-4">
        <button
          type="submit"
          disabled={disabled || isSubmitting}
          className="rounded-xl bg-blue-800 px-5 py-2.5 font-semibold text-white hover:bg-blue-900 disabled:opacity-50"
        >
          {isSubmitting ? "Menyimpan..." : "Simpan"}
        </button>
      </div>
    </form>
  );
}
