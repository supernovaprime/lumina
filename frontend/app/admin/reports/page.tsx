import type { Metadata } from "next";

import { ReportsManager } from "@/components/dashboard/ReportsManager";

export const metadata: Metadata = { title: "Reports" };

export default function AdminReportsPage() {
  return <ReportsManager />;
}
