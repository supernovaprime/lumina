import type { Metadata } from "next"

import LoginPage from "@/components/login/login-page"

export const metadata: Metadata = {
  title: "Sign in | Lumina",
  description: "Sign in to Lumina to manage bookings, customers, and account settings.",
}

export default function LoginRoute() {
  return <LoginPage />
}
