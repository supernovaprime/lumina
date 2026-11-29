import type { Metadata } from "next";

import { AdminListPage } from "@/components/dashboard/AdminListPage";

export const metadata: Metadata = { title: "Users" };

export default function AdminUsersPage() {
  return <AdminListPage kind="users" />;
}
