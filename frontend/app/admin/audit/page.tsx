import type { Metadata } from "next";

import { AuditManager } from "@/components/dashboard/AuditManager";

export const metadata: Metadata = { title: "Audit trail" };

export default function AdminAuditPage() {
  return <AuditManager />;
}
