import type { Metadata } from "next";

import { AdminListPage } from "@/components/dashboard/AdminListPage";

export const metadata: Metadata = { title: "Reports" };

export default function AdminReportsPage() {
  return <AdminListPage kind="reports" />;
}
