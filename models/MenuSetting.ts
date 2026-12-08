import { Schema, model, models, type Model } from "mongoose";

const MENU_SETTING_ID = "dashboard-menu-settings";

type MenuSettingRecord = {
  _id: string;
  disabledMenus: string[];
};

const menuSettingSchema = new Schema(
  {
    _id: { type: String, default: MENU_SETTING_ID },
    disabledMenus: { type: [String], default: [] },
  },
  { versionKey: false },
);

export const MenuSetting =
  (models.MenuSetting as Model<MenuSettingRecord> | undefined) ??
  model<MenuSettingRecord>("MenuSetting", menuSettingSchema);
