import type { Metadata } from "next";

import { AdminListPage } from "@/components/dashboard/AdminListPage";

export const metadata: Metadata = { title: "Activity" };

export default function AdminActivityPage() {
  return <AdminListPage kind="activity" />;
}
