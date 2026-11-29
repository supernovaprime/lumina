import type { Metadata } from "next";

import { AdminDetailPage } from "@/components/dashboard/AdminDetailPage";

export const metadata: Metadata = { title: "User detail" };

export default function AdminUserDetailRoute({ params }: { params: { id: string } }) {
  return <AdminDetailPage kind="users" id={params.id} />;
}
