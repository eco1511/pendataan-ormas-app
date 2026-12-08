import AccountSettingsClient from '@/components/auth/AccountSettingsClient';
import { requireMenuEnabled } from "@/services/menu-settings.service";

export default async function AccountSettingsPage() {
  await requireMenuEnabled("pengaturan-akun");
  return <AccountSettingsClient />;
}
