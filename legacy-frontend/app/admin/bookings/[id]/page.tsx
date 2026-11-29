import type { Metadata } from "next";

import { AdminDetailPage } from "@/components/dashboard/AdminDetailPage";

export const metadata: Metadata = { title: "Booking detail" };

export default function AdminBookingDetailRoute({ params }: { params: { id: string } }) {
  return <AdminDetailPage kind="bookings" id={params.id} />;
}
