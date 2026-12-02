import type { AuthUser } from "@/lib/api"

export type AuthSession = {
  accessToken: string
  user: AuthUser
  customer?: Record<string, unknown> | null
  business?: Record<string, unknown> | null
}

const SESSION_KEY = "lumina.session"

function isAccessTokenExpired(token: string): boolean {
  const parts = token.split(".")
  if (parts.length !== 3) return false

  try {
    const payload = parts[1].replaceAll("-", "+").replaceAll("_", "/")
    const decoded = JSON.parse(window.atob(payload)) as { exp?: unknown }
    return typeof decoded.exp === "number" && decoded.exp * 1000 <= Date.now()
  } catch {
    return false
  }
}

function storageFor(remember: boolean): Storage | null {
  if (typeof window === "undefined") return null
  return remember ? window.localStorage : window.sessionStorage
}

export function saveSession(session: AuthSession, remember = true): void {
  const target = storageFor(remember)
  const other = storageFor(!remember)

  try {
    other?.removeItem(SESSION_KEY)
    target?.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    return
  }
}

export function getSession(): AuthSession | null {
  if (typeof window === "undefined") return null

  for (const storage of [window.localStorage, window.sessionStorage]) {
    try {
      const raw = storage.getItem(SESSION_KEY)
      if (!raw) continue

      const parsed = JSON.parse(raw) as AuthSession
      if (!parsed?.accessToken || !parsed.user) continue

      if (isAccessTokenExpired(parsed.accessToken)) {
        storage.removeItem(SESSION_KEY)
        continue
      }

      return parsed
    } catch {
      continue
    }
  }

  return null
}

export function getAccessToken(): string | null {
  return getSession()?.accessToken ?? null
}

export function clearSession(): void {
  if (typeof window === "undefined") return

  try {
    window.localStorage.removeItem(SESSION_KEY)
    window.sessionStorage.removeItem(SESSION_KEY)
  } catch {
    return
  }
}
