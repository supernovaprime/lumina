import type { Metadata } from "next";

import { AdminListPage } from "@/components/dashboard/AdminListPage";

export const metadata: Metadata = { title: "Businesses" };

export default function AdminBusinessesPage() {
  return <AdminListPage kind="businesses" />;
}
