import { NextResponse } from "next/server";
import { getSession, hasRole } from "@/lib/auth";
import {
  isDisableableMenuId,
  type DisableableMenuId,
} from "@/lib/menu-settings";
import {
  getDisabledMenuIds,
  updateDisabledMenuIds,
} from "@/services/menu-settings.service";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }

  try {
    return NextResponse.json({
      success: true,
      disabledMenus: await getDisabledMenuIds(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : "Gagal memuat pengaturan menu.",
      },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!hasRole(session, ["Administrator"])) {
    return NextResponse.json(
      { success: false, message: "Hanya Administrator yang dapat mengubah menu." },
      { status: 403 },
    );
  }

  try {
    const body = await request.json();
    if (
      !Array.isArray(body?.disabledMenus) ||
      !body.disabledMenus.every(
        (menu: unknown) =>
          typeof menu === "string" && isDisableableMenuId(menu),
      )
    ) {
      return NextResponse.json(
        { success: false, message: "Daftar menu tidak valid." },
        { status: 400 },
      );
    }

    const disabledMenus = [...new Set(body.disabledMenus)] as DisableableMenuId[];
    await updateDisabledMenuIds(disabledMenus);
    return NextResponse.json({
      success: true,
      message: "Pengaturan menu berhasil disimpan.",
      disabledMenus,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : "Gagal menyimpan pengaturan menu.",
      },
      { status: 500 },
    );
  }
}
