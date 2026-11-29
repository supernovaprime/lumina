"use client"

import { useSyncExternalStore } from "react"
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react"

export type ToastTone = "success" | "warn" | "error" | "info"

export type ToastOptions = {
  description?: string
  duration?: number
}

type ToastItem = {
  id: number
  tone: ToastTone
  title: string
  description?: string
}

const DEFAULT_DURATION = 4200
const EMPTY_TOASTS: ToastItem[] = []

let toasts: ToastItem[] = []
let nextId = 0
const listeners = new Set<() => void>()
const timers = new Map<number, ReturnType<typeof setTimeout>>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot() {
  return toasts
}

function getServerSnapshot() {
  return EMPTY_TOASTS
}

function emit() {
  for (const listener of listeners) listener()
}

export function dismissToast(id: number) {
  const timer = timers.get(id)
  if (timer) clearTimeout(timer)
  timers.delete(id)
  toasts = toasts.filter((item) => item.id !== id)
  emit()
}

function notify(tone: ToastTone, title: string, options?: ToastOptions) {
  const id = ++nextId
  const duration = options?.duration ?? DEFAULT_DURATION

  toasts = [
    ...toasts,
    { id, tone, title, description: options?.description },
  ].slice(-4)
  emit()

  if (duration > 0) {
    timers.set(id, setTimeout(() => dismissToast(id), duration))
  }

  return id
}

export const toast = {
  success: (title: string, options?: ToastOptions) => notify("success", title, options),
  warn: (title: string, options?: ToastOptions) => notify("warn", title, options),
  error: (title: string, options?: ToastOptions) => notify("error", title, options),
  info: (title: string, options?: ToastOptions) => notify("info", title, options),
  dismiss: dismissToast,
  clear: () => {
    for (const timer of timers.values()) clearTimeout(timer)
    timers.clear()
    toasts = []
    emit()
  },
}

const toneIcons = {
  success: CheckCircle2,
  warn: AlertTriangle,
  error: XCircle,
  info: Info,
}

const toneLabels = {
  success: "Success",
  warn: "Warning",
  error: "Error",
  info: "Information",
}

export function ToastViewport() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  return (
    <div className="toast-viewport" aria-label="Notifications">
      {items.map((item) => {
        const Icon = toneIcons[item.tone]

        return (
          <div
            className={`toast-item toast-${item.tone}`}
            key={item.id}
            role={item.tone === "error" ? "alert" : "status"}
            aria-atomic="true"
          >
            <span className="toast-icon" aria-hidden="true"><Icon size={18} /></span>
            <div className="toast-copy">
              <strong>{toneLabels[item.tone]}</strong>
              <span className="toast-title">{item.title}</span>
              {item.description ? <span className="toast-description">{item.description}</span> : null}
            </div>
            <button
              type="button"
              className="toast-close"
              aria-label={`Dismiss ${toneLabels[item.tone].toLowerCase()} notification`}
              onClick={() => dismissToast(item.id)}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
