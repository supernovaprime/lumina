import type { Metadata } from "next";

import { AdminDetailPage } from "@/components/dashboard/AdminDetailPage";

export const metadata: Metadata = { title: "Business detail" };

export default function AdminBusinessDetailRoute({ params }: { params: { id: string } }) {
  return <AdminDetailPage kind="businesses" id={params.id} />;
}
