import type { Metadata } from "next";

import { AdminSettingsPage } from "@/components/dashboard/AdminSettingsPage";

export const metadata: Metadata = { title: "Settings" };

export default function AdminSettingsPageClient() {
  return <AdminSettingsPage />;
}