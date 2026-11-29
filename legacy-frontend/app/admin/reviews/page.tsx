import type { Metadata } from "next";

import { AdminListPage } from "@/components/dashboard/AdminListPage";

export const metadata: Metadata = { title: "Reviews" };

export default function AdminReviewsPage() {
  return <AdminListPage kind="reviews" />;
}
