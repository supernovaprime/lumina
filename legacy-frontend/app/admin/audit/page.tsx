import type { Metadata } from "next";

import { AdminListPage } from "@/components/dashboard/AdminListPage";

export const metadata: Metadata = { title: "Audit trail" };

export default function AdminAuditPage() {
  return <AdminListPage kind="audit" />;
}
