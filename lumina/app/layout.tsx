import type { Metadata } from "next"

import "./globals.css"
import { RouteLoadingProvider } from "@/components/route-loading"
import { ThemeProvider } from "@/components/theme-provider"
import { ToastViewport } from "@/components/toast"

export const metadata: Metadata = {
  icons: {
    icon: [{ url: "/svgs/lumina.svg", type: "image/svg+xml", sizes: "any" }],
    shortcut: "/svgs/lumina.svg",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <RouteLoadingProvider>
            {children}
            <ToastViewport />
          </RouteLoadingProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
