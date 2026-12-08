import { requireMenuEnabled } from "@/services/menu-settings.service";

export default async function DataOrmasLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireMenuEnabled("data-ormas");
  return children;
}
