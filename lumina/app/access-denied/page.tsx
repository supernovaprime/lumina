import type { Metadata } from "next"

import AccessDeniedPage from "@/components/access-denied/access-denied-page"

export const metadata: Metadata = {
  title: "Access denied | Lumina",
  description: "This Lumina account has been deactivated by an administrator.",
}

export default async function Page({ searchParams }: { searchParams: Promise<{ email?: string | string[] | undefined }> }) {
  const params = await searchParams
  const email = Array.isArray(params.email) ? params.email[0] ?? "" : params.email ?? ""

  return <AccessDeniedPage email={email} />
}
