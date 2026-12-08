import { connectMongoDB } from "@/lib/mongodb";
import {
  isDisableableMenuId,
  type DisableableMenuId,
} from "@/lib/menu-settings";
import { MenuSetting } from "@/models/MenuSetting";
import { notFound } from "next/navigation";

const MENU_SETTING_ID = "dashboard-menu-settings";

export async function getDisabledMenuIds(): Promise<DisableableMenuId[]> {
  await connectMongoDB();
  const setting = await MenuSetting.findOne({ _id: MENU_SETTING_ID }).lean();
  return (setting?.disabledMenus ?? []).filter(isDisableableMenuId);
}

export async function updateDisabledMenuIds(
  disabledMenus: DisableableMenuId[],
): Promise<void> {
  await connectMongoDB();
  await MenuSetting.findByIdAndUpdate(
    MENU_SETTING_ID,
    { $set: { disabledMenus } },
    { upsert: true, setDefaultsOnInsert: true },
  );
}

export async function requireMenuEnabled(
  menuId: DisableableMenuId,
): Promise<void> {
  const disabledMenus = await getDisabledMenuIds();
  if (disabledMenus.includes(menuId)) {
    notFound();
  }
}
