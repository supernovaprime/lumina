import type { Metadata } from "next";

import { ActivityLedgerManager } from "@/components/dashboard/ActivityLedgerManager";

export const metadata: Metadata = { title: "Activity ledger" };

export default function AdminActivityPage() {
  return <ActivityLedgerManager />;
}
