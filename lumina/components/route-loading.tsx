"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { usePathname, useRouter } from "next/navigation"

import { LuminaSvg } from "@/components/lumina-svg"

type NavigateOptions = {
  replace?: boolean
}

type RouteLoadingContextValue = {
  navigate: (href: string, options?: NavigateOptions) => void
  startLoading: () => void
  stopLoading: () => void
}

const LOADING_DELAY_MS = 500

const RouteLoadingContext = createContext<RouteLoadingContextValue | null>(null)

export function useRouteLoading() {
  const context = useContext(RouteLoadingContext)
  if (!context) {
    throw new Error("useRouteLoading must be used inside RouteLoadingProvider")
  }
  return context
}

export function RouteLoadingProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [visible, setVisible] = useState(false)
  const timerRef = useRef<number | null>(null)
  const activeRef = useRef(false)

  const stopLoading = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    activeRef.current = false
    setVisible(false)
  }, [])

  const startLoading = useCallback(() => {
    if (activeRef.current) return
    activeRef.current = true
    timerRef.current = window.setTimeout(() => {
      setVisible(true)
      timerRef.current = null
    }, LOADING_DELAY_MS)
  }, [])

  const navigate = useCallback((href: string, options?: NavigateOptions) => {
    startLoading()
    if (options?.replace) {
      router.replace(href)
    } else {
      router.push(href)
    }
  }, [router, startLoading])

  useEffect(() => {
    const timeout = window.setTimeout(() => stopLoading(), 0)
    return () => window.clearTimeout(timeout)
  }, [pathname, stopLoading])

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }

      const anchor = (event.target as Element | null)?.closest("a")
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return

      const href = anchor.getAttribute("href")
      if (!href || href.startsWith("#")) return

      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (url.pathname === pathname) return

      event.preventDefault()
      navigate(`${url.pathname}${url.search}${url.hash}`)
    }

    document.addEventListener("click", handleClick, true)
    return () => document.removeEventListener("click", handleClick, true)
  }, [navigate, pathname])

  return (
    <RouteLoadingContext.Provider value={{ navigate, startLoading, stopLoading }}>
      {children}
      <div className={`route-loading ${visible ? "is-visible" : ""}`} role="status" aria-live="polite" aria-label="Loading page" aria-hidden={!visible}>
        <div className="route-loading-mark">
          <LuminaSvg loading />
        </div>
        <span className="route-loading-label">Loading</span>
      </div>
    </RouteLoadingContext.Provider>
  )
}
