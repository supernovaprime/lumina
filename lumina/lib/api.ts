import { clearSession, getAccessToken } from "@/lib/auth"

export type UserRole = "CUSTOMER" | "BUSINESS" | "ADMIN"

export type AuthUser = {
  id: string
  email: string
  role: UserRole
  name?: string | null
  avatarUrl?: string | null
}

export type LoginInput = {
  email: string
  password: string
}

export type LoginResult = {
  user: AuthUser
  customer?: Record<string, unknown> | null
  business?: Record<string, unknown> | null
  accessToken: string
}

export type RegisterCustomerInput = {
  firstName: string
  lastName: string
  email: string
  password: string
  phone?: string
}

export type RegisterCustomerResult = {
  userId: string
  email: string
  requiresVerification: boolean
}

type ApiSuccessResponse<T> = {
  success: true
  data: T
  meta?: Record<string, unknown>
}

type ApiErrorBody = {
  code?: string
  message?: string | string[]
  details?: unknown
  requestId?: string
}

type ApiErrorResponse = {
  success: false
  error?: ApiErrorBody
}

type ApiRequestOptions = RequestInit & {
  skipAuth?: boolean
}

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:7000/api/v1").replace(/\/+$/, "")

export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly details?: unknown

  constructor(message: string, options: { status: number; code?: string; details?: unknown }) {
    super(message)
    this.name = "ApiError"
    this.status = options.status
    this.code = options.code
    this.details = options.details
  }
}

function readMessage(body: ApiErrorResponse | undefined, status: number): { message: string; details?: unknown } {
  const raw = body?.error?.message
  const message = Array.isArray(raw) ? raw.join(", ") : raw

  return {
    message: message || `Request failed with status ${status}.`,
    details: body?.error?.details ?? (Array.isArray(raw) ? raw : undefined),
  }
}

export async function request<T>(path: string, init?: ApiRequestOptions): Promise<T> {
  let response: Response
  const { skipAuth, ...fetchInit } = init ?? {}
  const accessToken = skipAuth ? null : getAccessToken()
  const isFormData = typeof FormData !== "undefined" && fetchInit.body instanceof FormData

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...fetchInit,
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        Accept: "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(fetchInit.headers ?? {}),
      },
    })
  } catch {
    throw new ApiError("We couldn't reach the Lumina server. Check your connection and try again.", {
      status: 0,
      code: "NETWORK_ERROR",
    })
  }

  const text = await response.text()
  let payload: unknown

  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = undefined
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuth) clearSession()
    const parsed = readMessage(payload as ApiErrorResponse | undefined, response.status)
    throw new ApiError(parsed.message, {
      status: response.status,
      code: (payload as ApiErrorResponse | undefined)?.error?.code,
      details: parsed.details,
    })
  }

  if (!payload || typeof payload !== "object" || !("data" in payload)) {
    throw new ApiError("Unexpected response from the Lumina server.", {
      status: response.status,
      code: "INVALID_RESPONSE",
    })
  }

  return (payload as ApiSuccessResponse<T>).data
}

export function login(input: LoginInput) {
  return request<LoginResult>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
    skipAuth: true,
  })
}

export function registerCustomer(input: RegisterCustomerInput) {
  return request<RegisterCustomerResult>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ ...input, role: "CUSTOMER" }),
    skipAuth: true,
  })
}

export function toQuery(params: Record<string, string | number | boolean | null | undefined>) {
  const search = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue
    search.set(key, String(value))
  }

  const query = search.toString()
  return query ? `?${query}` : ""
}
