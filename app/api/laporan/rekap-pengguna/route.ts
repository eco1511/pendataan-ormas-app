import { NextResponse } from "next/server";
import { getSession, hasRole } from "@/lib/auth";
import { getUserWorkRecap } from "@/services/ormas.service";

export async function GET() {
  const user = await getSession();
  if (!hasRole(user, ["Administrator"])) {
    return NextResponse.json(
      { success: false, message: "Hanya Administrator yang dapat melihat rekap pengguna." },
      { status: 403 },
    );
  }

  try {
    return NextResponse.json({
      success: true,
      data: await getUserWorkRecap(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Gagal memuat rekap pengguna.",
      },
      { status: 500 },
    );
  }
}
