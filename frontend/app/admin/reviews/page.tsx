import type { Metadata } from "next";

import { ReviewsManager } from "@/components/dashboard/ReviewsManager";

export const metadata: Metadata = { title: "Reviews" };

export default function AdminReviewsPage() {
  return <ReviewsManager />;
}
