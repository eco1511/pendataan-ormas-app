import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getIncompleteOrmasRecap } from "@/services/ormas.service";

export async function GET() {
  const user = await getSession();
  if (!user) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }

  try {
    return NextResponse.json({
      success: true,
      ...(await getIncompleteOrmasRecap()),
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : "Gagal memuat rekap data.",
      },
      { status: 500 },
    );
  }
}
