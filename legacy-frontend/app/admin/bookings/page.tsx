import type { Metadata } from "next";

import { AdminListPage } from "@/components/dashboard/AdminListPage";

export const metadata: Metadata = { title: "Bookings" };

export default function AdminBookingsPage() {
  return <AdminListPage kind="bookings" />;
}
