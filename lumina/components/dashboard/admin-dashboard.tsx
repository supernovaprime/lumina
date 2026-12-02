"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { useTheme } from "next-themes"

import { LuminaSvg } from "@/components/lumina-svg"
import { useRouteLoading } from "@/components/route-loading"
import { ThemeToggle } from "@/components/theme-toggle"
import { toast } from "@/components/toast"
import { ApiError, type UserRole } from "@/lib/api"
import {
  activateAdminUser,
  cancelAdminBooking,
  createAdminActivity,
  createAdminUser,
  deactivateAdminBusiness,
  deactivateAdminUser,
  deleteAdminReview,
  generateAdminReport,
  getAdminBookingDetail,
  getAdminBusinessDetail,
  getAdminDashboard,
  getAdminProfile,
  getAdminSettings,
  getAdminUser,
  getAdminReportStatus,
  getAuditLog,
  hideAdminReview,
  getAdminPayment,
  listAdminActivity,
  listAdminBookings,
  listAdminCustomers,
  listAdminPayments,
  listAdminBusinesses,
  listAdminReportJobs,
  listAdminReviews,
  listAdminUnreadNotifications,
  listAdminUsers,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
  refundAdminPayment,
  unhideAdminReview,
  updateAdminProfile,
  updateAdminSettings,
  updateAdminUser,
  uploadAdminAvatar,
  verifyAdminBusiness,
  type AdminActivityLog,
  type AdminUserSettings,
  type AdminPaymentDetail,
  type AdminUserDetail,
  type AdminPaymentSummary,
  type ApiListMeta,
  type AdminAuditLog,
  type AdminBookingDetail,
  type AdminBookingSummary,
  type AdminBusinessDetail,
  type AdminBusinessSummary,
  type AdminDashboardMetrics,
  type AdminNotification,
  type AdminProfile,
  type AdminReportJob,
  type AdminReportType,
  type AdminReview,
  type AdminUserSummary,
} from "@/lib/admin-api"
import { clearSession, getSession } from "@/lib/auth"
import { dicebearAvatarUrl } from "@/lib/utils"

type IconName =
  | "grid" | "calendar" | "building" | "users" | "chart" | "card" | "settings"
  | "help" | "search" | "bell" | "chevron" | "arrow" | "car" | "check"
  | "close" | "plus" | "download" | "droplet" | "sparkle" | "menu" | "more"
  | "shield" | "logout"

function Icon({ name, size = 20, className = "" }: { name: IconName; size?: number; className?: string }) {
  const paths: Record<IconName, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
    calendar: <><path d="M7 3v3M17 3v3M4 9h16" /><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 13h2M14 13h2M8 17h2" /></>,
    building: <><path d="M4 21V5l8-3 8 3v16M8 9h2M14 9h2M8 13h2M14 13h2M9 21v-4h6v4" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M16 4a4 4 0 0 1 0 7.5M22 21v-2a4 4 0 0 0-3-3.7" /></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20V7" /></>,
    card: <><rect x="2" y="5" width="20" height="14" rx="3" /><path d="M2 10h20M6 15h4" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19 15a2 2 0 0 0 .4 2.2l.1.1-2.2 2.2-.1-.1A2 2 0 0 0 15 19a2 2 0 0 0-1.8 1.2v.2h-3v-.2A2 2 0 0 0 8.3 19a2 2 0 0 0-2.2.4l-.1.1-2.2-2.2.1-.1A2 2 0 0 0 4.3 15 2 2 0 0 0 3 13.2H3v-3h.2A2 2 0 0 0 4.3 8a2 2 0 0 0-.4-2.2l-.1-.1L6 3.5l.1.1A2 2 0 0 0 8.3 4a2 2 0 0 0 1.8-1.2V2.6h3v.2A2 2 0 0 0 15 4a2 2 0 0 0 2.2-.4l.1-.1 2.2 2.2-.1.1A2 2 0 0 0 19 8a2 2 0 0 0 1.2 1.8h.2v3h-.2A2 2 0 0 0 19 15Z" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.7 2.7 0 1 1 4.4 2.1c-1 .8-1.9 1.4-1.9 2.9M12 18h.01" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    car: <><path d="m5 16-1 4M19 16l1 4M3 12l2-6a2 2 0 0 1 2-1.4h10A2 2 0 0 1 19 6l2 6" /><path d="M5 11h14a3 3 0 0 1 3 3v3H2v-3a3 3 0 0 1 3-3Z" /><circle cx="6" cy="14.5" r="1" fill="currentColor" stroke="none" /><circle cx="18" cy="14.5" r="1" fill="currentColor" stroke="none" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    plus: <path d="M12 5v14M5 12h14" />,
    download: <><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></>,
    droplet: <path d="M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13Z" />,
    sparkle: <><path d="m12 3 1.2 4.3L17 9l-3.8 1.7L12 15l-1.2-4.3L7 9l3.8-1.7Z" /><path d="m19 15 .6 2.4L22 18l-2.4.6L19 21l-.6-2.4L16 18l2.4-.6Z" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    more: <><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" /></>,
    shield: <><path d="M12 3 4 6v5c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10V6Z" /><path d="m9 12 2 2 4-4" /></>,
    logout: <><path d="M14 3h4a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-4" /><path d="m10 17 5-5-5-5M15 12H3" /></>,
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

const workspaceNav: [IconName, string][] = [
  ["grid", "Overview"],
  ["bell", "Notifications"],
  ["chart", "Activity"],
  ["card", "Payments"],
]

const managementNav: [IconName, string][] = [
  ["users", "Users"],
  ["users", "Customers"],
  ["building", "Businesses"],
  ["calendar", "Bookings"],
  ["sparkle", "Reviews"],
  ["download", "Reports"],
  ["shield", "Audit log"],
]

const systemNav: [IconName, string][] = [
  ["settings", "Profile"],
  ["help", "Help"],
]

const statusLabels: Record<string, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CONFIRMED: "Confirmed",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  PARTIAL_REFUNDED: "Partially refunded",
  PROCESSING: "Processing",
  FAILED: "Failed",
  NO_SHOW: "No show",
}

type HelpFeature = {
  title: string
  summary: string
  how: string[]
  tip: string
}

const HELP_FEATURES: Record<string, HelpFeature> = {
  Dashboard: {
    title: "Dashboard",
    summary: "A live overview of bookings, revenue, active businesses, pending verification, and account growth.",
    how: ["Open Overview from the sidebar.", "Change the date range with the calendar control.", "Use the metric cards to jump into the related workspace."],
    tip: "Refresh if a metric looks stale; dashboard numbers are cached briefly on the backend.",
  },
  Notifications: {
    title: "Notifications",
    summary: "Unread system alerts generated by bookings, business reviews, and platform events.",
    how: ["Open the bell in the header or the Notifications workspace.", "Select an alert to mark it as read.", "Use Mark all as read to clear the queue."],
    tip: "Alerts are delivered in-app from MongoDB and do not send email by themselves.",
  },
  Activity: {
    title: "Activity",
    summary: "A searchable ledger of administrative and platform events.",
    how: ["Open Activity from the workspace navigation.", "Filter by status, source, actor, or date.", "Export the filtered result when you need a record."],
    tip: "Use the source filter to separate dashboard events from review and account events.",
  },
  Users: {
    title: "Users",
    summary: "The full account directory for customers, businesses, and administrators.",
    how: ["Open Users and search by name or email.", "Open a user to view linked profiles and account state.", "Create, edit, activate, or deactivate accounts from this workspace."],
    tip: "You cannot deactivate your own account from this screen.",
  },
  Businesses: {
    title: "Businesses",
    summary: "The verification queue and operating status for every wash partner.",
    how: ["Open Businesses to review pending partners.", "Open a business to inspect its profile and services.", "Approve, reject, or deactivate a business from the detail view."],
    tip: "Approving a business also activates it so it can accept bookings.",
  },
  Bookings: {
    title: "Bookings",
    summary: "The appointment ledger across every business and service.",
    how: ["Open Bookings and filter by date, status, business, or customer.", "Open a booking to inspect payment and service details.", "Cancel a booking when the customer cannot attend."],
    tip: "Use exact-date filters when you need a single day's schedule.",
  },
  Reviews: {
    title: "Reviews",
    summary: "Customer feedback moderation for the marketplace.",
    how: ["Open Reviews and sort by rating or date.", "Hide an inappropriate review with a reason.", "Unhide a review when it has been corrected."],
    tip: "Deleting a review is permanent; hiding is reversible.",
  },
  Reports: {
    title: "Reports",
    summary: "CSV exports for bookings, revenue, businesses, and users.",
    how: ["Open Reports and choose the report type.", "Set the date range and business filter if needed.", "Generate the report and download it from the job row."],
    tip: "Large reports run as background jobs, so refresh the status if the download is not ready.",
  },
  Payments: {
    title: "Payments",
    summary: "Payment status, revenue totals, refunds, and payment-level details.",
    how: ["Open Payments and filter by status, method, or date.", "Open a payment to view its linked booking.", "Issue a full or partial refund from the detail view."],
    tip: "Only completed payments are eligible for refunds.",
  },
  "Audit log": {
    title: "Audit log",
    summary: "A Prisma-backed trail of sensitive administrative actions.",
    how: ["Open Audit log from the management navigation.", "Filter by action, entity, actor, or date.", "Select an entry to inspect its metadata."],
    tip: "Use this log to verify who changed an account, business, or payment state.",
  },
  Profile: {
    title: "Profile",
    summary: "Your administrator identity, Cloudinary photo, and personal console preferences.",
    how: ["Open Profile from the header avatar or sidebar.", "Edit your name and password in the My profile tab.", "Change appearance, dashboard, localization, notification, and visibility preferences in the Settings tab."],
    tip: "Uploading a new photo replaces the current one immediately; no save button is needed.",
  },
}

function SettingSelect({ id, label, hint, value, options, onChange }: { id: string; label: string; hint: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <div className="admin-field">
      <label htmlFor={id}>
        <strong>{label}</strong>
        <small>{hint}</small>
      </label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </div>
  )
}

function SettingToggle({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="settings-toggle">
      <span><strong>{label}</strong><small>{description}</small></span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  )
}

type DialogName =
  | "booking" | "insights" | "verification"
  | "create" | "report" | "notifications" | "activity"
  | "user-detail" | "user-edit" | "deactivate-user" | "business"
  | "audit-detail" | "payments" | "payment" | "refund" | "logout"
  | "help-feature"

type CreateForm = {
  email: string
  password: string
  firstName: string
  lastName: string
  phone: string
}

const ACTIVITY_PAGE_SIZE = 25
const AUDIT_PAGE_SIZE = 25
const PAYMENT_PAGE_SIZE = 25
const REPORT_PAGE_SIZE = 20
const REVIEW_PAGE_SIZE = 20

type ActivityFilterState = {
  q: string
  status: string
  source: string
  from: string
  to: string
}

const EMPTY_ACTIVITY_FILTERS: ActivityFilterState = {
  q: "",
  status: "",
  source: "",
  from: "",
  to: "",
}

type AuditFilterState = {
  action: string
  entity: string
  actorId: string
  from: string
  to: string
}

const EMPTY_AUDIT_FILTERS: AuditFilterState = {
  action: "",
  entity: "",
  actorId: "",
  from: "",
  to: "",
}

type ReviewFilterState = {
  q: string
  visibility: "" | "visible" | "hidden"
  minRating: string
  maxRating: string
}

const EMPTY_REVIEW_FILTERS: ReviewFilterState = {
  q: "",
  visibility: "",
  minRating: "",
  maxRating: "",
}

type ReportFilterState = {
  status: "" | "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED"
  type: "" | AdminReportType
}

const EMPTY_REPORT_FILTERS: ReportFilterState = {
  status: "",
  type: "",
}

const REPORT_TYPE_OPTIONS: {
  value: AdminReportType
  label: string
  description: string
  icon: IconName
}[] = [
  { value: "bookings", label: "Bookings", description: "Reservations, statuses, and service values.", icon: "calendar" },
  { value: "revenue", label: "Revenue", description: "Completed payments, refunds, and totals.", icon: "card" },
  { value: "businesses", label: "Businesses", description: "Verification, activity, and catalogue counts.", icon: "building" },
  { value: "users", label: "Users", description: "Accounts, roles, and contact details.", icon: "users" },
]

function reportTypeLabel(value: string) {
  return REPORT_TYPE_OPTIONS.find((option) => option.value === value)?.label ?? statusLabel(value)
}

function reviewCustomerName(review: AdminReview) {
  return [review.customer?.firstName, review.customer?.lastName].filter(Boolean).join(" ")
    || review.customer?.email
    || "Customer"
}

const DEFAULT_USER_SETTINGS: AdminUserSettings = {
  appearance: { theme: "system", density: "comfortable" },
  dashboard: { defaultRange: "30 days", pageSize: 20 },
  localization: { timezone: "Africa/Accra", dateFormat: "DD/MM/YYYY", currency: "GHC" },
  notifications: { email: true, sms: true, inApp: true },
  privacy: { showProfileToCustomers: false, showProfileToBusinesses: true },
}

const THEME_STORAGE_KEY = "theme"

type ThemePreference = AdminUserSettings["appearance"]["theme"]

function getExplicitThemePreference(): ThemePreference | null {
  if (typeof window === "undefined") return null
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
  return stored === "light" || stored === "dark" ? stored : null
}

type UserFilterState = {
  q: string
  role: UserRole | ""
  sortBy: "createdAt" | "email" | "lastLoginAt"
  sortOrder: "asc" | "desc"
}

const EMPTY_USER_FILTERS: UserFilterState = {
  q: "",
  role: "",
  sortBy: "createdAt",
  sortOrder: "desc",
}

type CustomerFilterState = {
  q: string
  sortBy: "createdAt" | "email" | "lastLoginAt"
  sortOrder: "asc" | "desc"
}

const EMPTY_CUSTOMER_FILTERS: CustomerFilterState = {
  q: "",
  sortBy: "createdAt",
  sortOrder: "desc",
}

type BookingFilterState = {
  date: string
  status: "" | "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "NO_SHOW"
  from: string
  to: string
}

const EMPTY_BOOKING_FILTERS: BookingFilterState = {
  date: "",
  status: "",
  from: "",
  to: "",
}

type BusinessFilterState = {
  q: string
  status: "" | "PENDING" | "APPROVED" | "REJECTED"
  isActive: "" | "true" | "false"
}

const EMPTY_BUSINESS_FILTERS: BusinessFilterState = {
  q: "",
  status: "",
  isActive: "",
}

type UserEditForm = {
  firstName: string
  lastName: string
  phone: string
  role: UserRole
}

function userRoleLabel(role: UserRole) {
  return role.charAt(0) + role.slice(1).toLowerCase()
}

function accountName(user: AdminUserSummary) {
  return [user.customer?.firstName, user.customer?.lastName].filter(Boolean).join(" ") || user.business?.name || user.email
}

function isOwnAccount(user: AdminUserSummary, profile: AdminProfile | null | undefined) {
  return Boolean(profile && (user.id === profile.id || user.email.toLowerCase() === profile.email.toLowerCase()))
}

function statusLabel(status: string) {
  const key = status?.toUpperCase?.() ?? ""
  if (statusLabels[key]) return statusLabels[key]
  if (!key) return "Unknown"
  return key.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function statusColor(label: string) {
  const value = label.toLowerCase()
  if (value.includes("cancel") || value.includes("no show")) return "dim"
  if (value.includes("pending")) return "purple"
  if (value.includes("progress")) return "blue"
  if (value.includes("confirm")) return "cyan"
  return "violet"
}

const AUDIT_METADATA_LABELS: Record<string, string> = {
  role: "Role",
  email: "Email",
  reason: "Reason",
  sections: "Sections updated",
  changes: "Changes",
  bookingsCancelled: "Bookings cancelled",
  publicId: "Public ID",
  refundId: "Refund ID",
  bookingId: "Booking ID",
  paymentId: "Payment ID",
  amountCents: "Amount (cents)",
  isPartial: "Partial refund",
  requestId: "Request ID",
  fileUrl: "Export file",
  anonymizedEmail: "Anonymized email",
  businessName: "Business",
  changedFields: "Changed fields",
  action: "Action",
}

function auditMetadataLabel(key: string) {
  if (AUDIT_METADATA_LABELS[key]) return AUDIT_METADATA_LABELS[key]
  const normalized = key.replaceAll("_", " ").replace(/([a-z0-9])([A-Z])/g, "$1 $2")
  return normalized.charAt(0).toUpperCase() + normalized.slice(1).toLowerCase()
}

function AuditMetadataValue({ value }: { value: unknown }) {
  if (Array.isArray(value)) {
    if (!value.length) return <span className="audit-metadata-empty">None</span>
    return (
      <div className="audit-metadata-chips">
        {value.map((entry, index) => (
          entry && typeof entry === "object"
            ? <div className="audit-metadata-chip audit-metadata-chip-block" key={index}><AuditMetadataValue value={entry} /></div>
            : <span className="audit-metadata-chip" key={index}><AuditMetadataValue value={entry} /></span>
        ))}
      </div>
    )
  }

  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
    if (!entries.length) return <span className="audit-metadata-empty">None</span>
    return (
      <dl className="audit-metadata-list nested">
        {entries.map(([key, nestedValue]) => (
          <div className="audit-metadata-item" key={key}>
            <dt>{auditMetadataLabel(key)}</dt>
            <dd><AuditMetadataValue value={nestedValue} /></dd>
          </div>
        ))}
      </dl>
    )
  }

  if (value === null || value === undefined || value === "") {
    return <span className="audit-metadata-empty">Not provided</span>
  }

  if (typeof value === "boolean") {
    return <span className={`audit-metadata-badge ${value ? "positive" : "neutral"}`}>{value ? "Yes" : "No"}</span>
  }

  return <bdi>{String(value)}</bdi>
}

const donutPalette: Record<string, string> = {
  cyan: "#30dcff",
  blue: "#2679ff",
  purple: "#875fff",
  violet: "#7c5cff",
  dim: "#26344c",
}

function bookingDonutBackground(legend: { count: number; color: string }[], total: number) {
  if (!total || !legend.length) return "conic-gradient(#26344c 0 100%)"

  let cursor = 0
  const stops = legend.map((item, index) => {
    const start = cursor
    cursor = index === legend.length - 1 ? 100 : cursor + (item.count / total) * 100
    return `${donutPalette[item.color] ?? donutPalette.violet} ${start.toFixed(2)}% ${cursor.toFixed(2)}%`
  })

  return `conic-gradient(${stops.join(", ")})`
}

function statusTone(status: string | null | undefined) {
  const value = (status ?? "").toLowerCase()
  if (["success", "completed", "confirmed", "refunded", "approved"].includes(value)) return "success"
  if (["failed", "failure", "cancelled", "canceled", "no_show", "rejected"].includes(value)) return "failed"
  if (["warning", "pending", "partial_refunded"].includes(value)) return "warning"
  if (["info", "processing", "in_progress"].includes(value)) return "info"
  return "info"
}

function formatCurrencyValue(value: number | string | null | undefined, compact = false, currency = "GHC") {
  const amount = Number(value ?? 0)
  const sign = amount < 0 ? "-" : ""
  const absolute = Math.abs(amount)

  if (compact) {
    for (const [size, suffix] of [[1_000_000_000, "B"], [1_000_000, "M"], [1_000, "K"]] as const) {
      if (absolute >= size) return `${sign}${currency} ${(absolute / size).toFixed(1).replace(/\.0$/, "")}${suffix}`
    }
    return `${sign}${currency} ${absolute.toFixed(absolute % 1 === 0 ? 0 : 1)}`
  }

  const [whole, cents] = absolute.toFixed(2).split(".")
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  return `${sign}${currency} ${grouped}.${cents}`
}

function formatNumber(value: number | null | undefined) {
  return new Intl.NumberFormat("en-US").format(value ?? 0)
}

function formatShortDateValue(value: string | null | undefined, dateFormat: string, timezone: string) {
  if (!value) return "—"
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return "unknown date"
  if (dateFormat === "MM/DD/YYYY") {
    return new Intl.DateTimeFormat("en-US", { month: "2-digit", day: "2-digit", year: "numeric", timeZone: timezone || undefined }).format(date)
  }
  if (dateFormat === "YYYY-MM-DD") {
    return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: timezone || undefined }).format(date)
  }
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: timezone || undefined }).format(date)
}

function timeAgo(value: string | null | undefined) {
  if (!value) return "just now"
  const timestamp = new Date(value).getTime()
  if (!Number.isFinite(timestamp)) return "unknown time"
  const difference = Date.now() - timestamp
  if (difference <= 0) return "just now"
  const seconds = Math.max(1, Math.floor(difference / 1000))
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "CW"
}

function rangeInfo(range: string) {
  const days = range === "7 days" ? 7 : range === "90 days" ? 90 : 30
  const to = new Date()
  const from = new Date(to)
  from.setDate(to.getDate() - days)
  return { from: from.toISOString(), to: to.toISOString(), days }
}

function bookingSeries(bookings: AdminBookingSummary[]) {
  const totals = new Map<string, number>()

  for (const booking of bookings) {
    const key = String(booking.date || booking.createdAt || "").slice(0, 10)
    if (!key) continue
    totals.set(key, (totals.get(key) ?? 0) + Number(booking.totalPrice ?? 0))
  }

  return [...totals.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-12)
}

function linePath(values: number[], width = 760, height = 230) {
  const points = (values.length ? values : [0, 0]).map((value, index, all) => {
    const max = Math.max(...all, 1)
    const x = all.length === 1 ? width / 2 : (index / (all.length - 1)) * width
    const y = height - (value / max) * (height - 24) - 12
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })

  return `M${points.join(" L")}`
}

function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : "Something went wrong while loading admin data."
}

function OrbIcon({ icon, tone }: { icon: IconName; tone: string }) {
  return (
    <div className={`orb-icon ${tone}`} aria-hidden="true">
      <div className="orb-shine" />
      <Icon name={icon} size={18} />
    </div>
  )
}

function DialogShell({ title, subtitle, onClose, children, wide = false, className = "" }: {
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
  className?: string
}) {
  return (
    <div className="admin-dialog-layer">
      <button className="admin-dialog-backdrop" onClick={onClose} aria-label="Close dialog" />
      <section className={`admin-dialog ${wide ? "wide" : ""} ${className}`.trim()} role="dialog" aria-modal="true" aria-label={title}>
        <div className="admin-dialog-head">
          <div><h3>{title}</h3>{subtitle ? <p>{subtitle}</p> : null}</div>
          <button onClick={onClose} aria-label="Close dialog"><Icon name="close" size={18} /></button>
        </div>
        <div className="admin-dialog-body">{children}</div>
      </section>
    </div>
  )
}

export default function AdminDashboard() {
  const { navigate } = useRouteLoading()
  const { theme: themePreference, setTheme } = useTheme()
  const [active, setActive] = useState("Overview")
  const [range, setRange] = useState("30 days")
  const [pageSize, setPageSize] = useState(20)
  const [menuOpen, setMenuOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [featureLoading, setFeatureLoading] = useState<string | null>(null)
  const [greeting, setGreeting] = useState("Good morning")
  const [dialog, setDialog] = useState<DialogName | null>(null)
  const [selectedBooking, setSelectedBooking] = useState<AdminBookingDetail | null>(null)
  const [selectedBusiness, setSelectedBusiness] = useState<AdminBusinessDetail | null>(null)
  const [users, setUsers] = useState<AdminUserSummary[]>([])
  const [userFilters, setUserFilters] = useState<UserFilterState>(EMPTY_USER_FILTERS)
  const [userPage, setUserPage] = useState(1)
  const [userMeta, setUserMeta] = useState<Pick<ApiListMeta, "page" | "total" | "totalPages">>({ page: 1, total: 0, totalPages: 1 })
  const [customers, setCustomers] = useState<AdminUserSummary[]>([])
  const [customerFilters, setCustomerFilters] = useState<CustomerFilterState>(EMPTY_CUSTOMER_FILTERS)
  const [customerPage, setCustomerPage] = useState(1)
  const [customerMeta, setCustomerMeta] = useState<Pick<ApiListMeta, "page" | "total" | "totalPages">>({ page: 1, total: 0, totalPages: 1 })
  const [bookingDirectory, setBookingDirectory] = useState<AdminBookingSummary[]>([])
  const [bookingFilters, setBookingFilters] = useState<BookingFilterState>(EMPTY_BOOKING_FILTERS)
  const [bookingPage, setBookingPage] = useState(1)
  const [bookingMeta, setBookingMeta] = useState<Pick<ApiListMeta, "page" | "total" | "totalPages">>({ page: 1, total: 0, totalPages: 1 })
  const [businesses, setBusinesses] = useState<AdminBusinessSummary[]>([])
  const [liveBusinessCount, setLiveBusinessCount] = useState(0)
  const [businessFilters, setBusinessFilters] = useState<BusinessFilterState>(EMPTY_BUSINESS_FILTERS)
  const [businessPage, setBusinessPage] = useState(1)
  const [businessMeta, setBusinessMeta] = useState<Pick<ApiListMeta, "page" | "total" | "totalPages">>({ page: 1, total: 0, totalPages: 1 })
  const [selectedUser, setSelectedUser] = useState<AdminUserDetail | null>(null)
  const [userEditForm, setUserEditForm] = useState<UserEditForm>({ firstName: "", lastName: "", phone: "", role: "CUSTOMER" })
  const [userReason, setUserReason] = useState("Administrative action")
  const [activity, setActivity] = useState<AdminActivityLog[]>([])
  const [activityFilters, setActivityFilters] = useState<ActivityFilterState>(EMPTY_ACTIVITY_FILTERS)
  const [activityPage, setActivityPage] = useState(1)
  const [activityMeta, setActivityMeta] = useState<Pick<ApiListMeta, "page" | "total" | "totalPages">>({ page: 1, total: 0, totalPages: 1 })
  const [payments, setPayments] = useState<AdminPaymentSummary[]>([])
  const [paymentMeta, setPaymentMeta] = useState<Pick<ApiListMeta, "page" | "total" | "totalPages">>({ page: 1, total: 0, totalPages: 1 })
  const [paymentSummary, setPaymentSummary] = useState({
    totalAmount: 0,
    completedAmount: 0,
    refundedAmount: 0,
    completedCount: 0,
    failedCount: 0,
    refundedCount: 0,
    processingCount: 0,
  })
  const [paymentPage, setPaymentPage] = useState(1)
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("")
  const [paymentMethodFilter, setPaymentMethodFilter] = useState("")
  const [paymentQuery, setPaymentQuery] = useState("")
  const [selectedPayment, setSelectedPayment] = useState<AdminPaymentDetail | null>(null)
  const [refundForm, setRefundForm] = useState({ reason: "", amountCents: "" })
  const [reviews, setReviews] = useState<AdminReview[]>([])
  const [reviewFilters, setReviewFilters] = useState<ReviewFilterState>(EMPTY_REVIEW_FILTERS)
  const [reviewPage, setReviewPage] = useState(1)
  const [reviewMeta, setReviewMeta] = useState<Pick<ApiListMeta, "page" | "total" | "totalPages">>({ page: 1, total: 0, totalPages: 1 })
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([])
  const [auditFilters, setAuditFilters] = useState<AuditFilterState>(EMPTY_AUDIT_FILTERS)
  const [auditPage, setAuditPage] = useState(1)
  const [auditMeta, setAuditMeta] = useState<Pick<ApiListMeta, "page" | "total" | "totalPages">>({ page: 1, total: 0, totalPages: 1 })
  const [selectedAudit, setSelectedAudit] = useState<AdminAuditLog | null>(null)
  const [reportJobs, setReportJobs] = useState<AdminReportJob[]>([])
  const [reportFilters, setReportFilters] = useState<ReportFilterState>(EMPTY_REPORT_FILTERS)
  const [reportPage, setReportPage] = useState(1)
  const [reportMeta, setReportMeta] = useState<Pick<ApiListMeta, "page" | "total" | "totalPages">>({ page: 1, total: 0, totalPages: 1 })
  const [reportJob, setReportJob] = useState<AdminReportJob | null>(null)
  const [reportType, setReportType] = useState<AdminReportType>("revenue")
  const [createRole, setCreateRole] = useState<UserRole>("BUSINESS")
  const [createRoleLocked, setCreateRoleLocked] = useState(false)
  const [createForm, setCreateForm] = useState<CreateForm>({ email: "", password: "", firstName: "", lastName: "", phone: "" })
  const [showCreatePassword, setShowCreatePassword] = useState(false)
  const [profileForm, setProfileForm] = useState({ name: "", currentPassword: "", newPassword: "" })
  const [profileTab, setProfileTab] = useState<"profile" | "settings">("profile")
  const [userSettings, setUserSettings] = useState<AdminUserSettings>(DEFAULT_USER_SETTINGS)
  const [settingsLoading, setSettingsLoading] = useState(false)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [selectedHelpFeature, setSelectedHelpFeature] = useState<HelpFeature | null>(null)
  const settingsLoadedRef = useRef(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const loadingToastRef = useRef<number | null>(null)
  const activityLoadingToastRef = useRef<number | null>(null)
  const auditLoadingToastRef = useRef<number | null>(null)
  const paymentLoadingToastRef = useRef<number | null>(null)
  const reviewLoadingToastRef = useRef<number | null>(null)
  const reportLoadingToastRef = useRef<number | null>(null)
  const userLoadingToastRef = useRef<number | null>(null)
  const customerLoadingToastRef = useRef<number | null>(null)
  const bookingLoadingToastRef = useRef<number | null>(null)
  const businessLoadingToastRef = useRef<number | null>(null)
  const hasActivityFilters = useMemo(
    () => Object.values(activityFilters).some((value) => value.trim().length > 0),
    [activityFilters],
  )
  const hasAuditFilters = useMemo(
    () => Object.values(auditFilters).some((value) => value.trim().length > 0),
    [auditFilters],
  )
  const hasUserFilters = useMemo(
    () => Boolean(
      userFilters.q.trim()
      || userFilters.role
      || userFilters.sortBy !== EMPTY_USER_FILTERS.sortBy
      || userFilters.sortOrder !== EMPTY_USER_FILTERS.sortOrder,
    ),
    [userFilters],
  )
  const hasCustomerFilters = useMemo(
    () => Boolean(
      customerFilters.q.trim()
      || customerFilters.sortBy !== EMPTY_CUSTOMER_FILTERS.sortBy
      || customerFilters.sortOrder !== EMPTY_CUSTOMER_FILTERS.sortOrder,
    ),
    [customerFilters],
  )
  const hasBusinessFilters = useMemo(
    () => Boolean(
      businessFilters.q.trim()
      || businessFilters.status
      || businessFilters.isActive,
    ),
    [businessFilters],
  )
  const hasBookingFilters = useMemo(
    () => Object.values(bookingFilters).some((value) => value.trim().length > 0),
    [bookingFilters],
  )

  function formatCurrency(value: number | string | null | undefined, compact = false) {
    return formatCurrencyValue(value, compact, userSettings.localization.currency)
  }

  function formatShortDate(value: string | null | undefined) {
    return formatShortDateValue(value, userSettings.localization.dateFormat, userSettings.localization.timezone)
  }

  const activeBookingsOnPage = bookingDirectory.filter((booking) => ["PENDING", "CONFIRMED", "IN_PROGRESS"].includes(booking.status)).length
  const completedBookingsOnPage = bookingDirectory.filter((booking) => booking.status === "COMPLETED").length
  const bookingValueOnPage = bookingDirectory.reduce((total, booking) => total + Number(booking.totalPrice ?? 0), 0)
  const activeUsersOnPage = users.filter((user) => user.isActive).length
  const customersOnPage = users.filter((user) => user.role === "CUSTOMER").length
  const activeCustomersOnPage = customers.filter((customer) => customer.isActive).length
  const verifiedCustomersOnPage = customers.filter((customer) => Boolean(customer.emailVerified)).length
  const customersWithBookingsOnPage = customers.filter((customer) => Boolean(customer.customer?.bookingCount)).length
  const pendingBusinessesOnPage = businesses.filter((business) => business.verificationStatus === "PENDING").length
  const activeBusinessesOnPage = businesses.filter((business) => business.isActive).length
  const businessServicesOnPage = businesses.reduce((total, business) => total + Number(business._count?.services ?? 0), 0)
  const visibleReviewsOnPage = reviews.filter((review) => !review.isHidden).length
  const hiddenReviewsOnPage = reviews.filter((review) => review.isHidden).length
  const averageReviewRating = reviews.length
    ? reviews.reduce((total, review) => total + Number(review.rating ?? 0), 0) / reviews.length
    : 0
  const completedReportsOnPage = reportJobs.filter((job) => job.status === "COMPLETED").length
  const processingReportsOnPage = reportJobs.filter((job) => job.status === "PROCESSING" || job.status === "PENDING").length
  const failedReportsOnPage = reportJobs.filter((job) => job.status === "FAILED").length
  const hasReviewFilters = Boolean(reviewFilters.q.trim() || reviewFilters.visibility || reviewFilters.minRating || reviewFilters.maxRating)
  const hasReportFilters = Boolean(reportFilters.status || reportFilters.type)
  const reportWindow = rangeInfo(range)
  const [data, setData] = useState<{
    metrics: AdminDashboardMetrics | null
    profile: AdminProfile | null
    bookings: AdminBookingSummary[]
    businesses: AdminBusinessSummary[]
    notifications: AdminNotification[]
  }>({ metrics: null, profile: null, bookings: [], businesses: [], notifications: [] })

  const loadData = useCallback(async (silent = false) => {
    const session = getSession()
    if (!session || session.user.role !== "ADMIN") {
      setLoading(false)
      return
    }

    if (silent) setRefreshing(true)
    else {
      setLoading(true)
      if (loadingToastRef.current === null) {
        loadingToastRef.current = toast.info("Loading dashboard data", {
          description: "Fetching live platform metrics.",
          duration: 0,
        })
      }
    }
    setError(null)

    const { from, to } = rangeInfo(range)

    try {
      const [metrics, profile, bookings, businesses, liveBusinesses, notifications] = await Promise.all([
        getAdminDashboard(),
        getAdminProfile(),
        listAdminBookings({ from, to, limit: 100 }),
        listAdminBusinesses({ status: "PENDING", limit: 100 }),
        listAdminBusinesses({ isActive: "true", limit: 1 }),
        listAdminUnreadNotifications(),
      ])

      setData({
        metrics,
        profile,
        bookings: bookings.data,
        businesses: businesses.data,
        notifications: notifications.data,
      })
      setLiveBusinessCount(Number(liveBusinesses.meta.total ?? liveBusinesses.data.length))

      void createAdminActivity({
        title: "Dashboard metrics loaded",
        detail: "Platform overview refreshed successfully.",
        status: "success",
        source: "dashboard",
      }).catch(() => undefined)
    } catch (loadError) {
      if (loadError instanceof ApiError && (loadError.status === 401 || loadError.status === 403)) {
        clearSession()
        toast.error("Admin session ended", { description: "Sign in again to continue." })
        navigate("/login", { replace: true })
        return
      }

      const message = errorMessage(loadError)
      setError(message)
      toast.error("Couldn't load dashboard", { description: message })
    } finally {
      setLoading(false)
      setRefreshing(false)
      if (!silent && loadingToastRef.current !== null) {
        toast.dismiss(loadingToastRef.current)
        loadingToastRef.current = null
      }
    }
  }, [range, navigate])

  useEffect(() => {
    const session = getSession()
    if (!session || session.user.role !== "ADMIN") {
      toast.error("Admin access required", { description: "Sign in with an admin account to view this workspace." })
      navigate("/login", { replace: true })
    }
  }, [navigate])

  useEffect(() => {
    const timeout = window.setTimeout(() => { void loadData() }, 0)
    return () => window.clearTimeout(timeout)
  }, [loadData])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const hour = new Date().getHours()
      setGreeting(hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening")
    }, 0)
    return () => window.clearTimeout(timeout)
  }, [])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && typeof event.key === "string" && event.key.toLowerCase() === "k") {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const metrics = data.metrics
  const profile = data.profile
  const bookings = data.bookings
  const notifications = data.notifications
  const pendingBusinesses = data.businesses
  const pendingCount = metrics?.pendingVerifications ?? pendingBusinesses.length
  const displayName = profile?.name || profile?.email?.split("@")[0] || "Admin"
  const avatarSrc = profile?.avatarUrl || dicebearAvatarUrl(profile?.email || displayName)
  const roleLabel = "Administrator"

  const series = useMemo(() => bookingSeries(bookings), [bookings])
  const chartValues = series.map(([, value]) => value)
  const chartLabels = series.map(([date]) => formatShortDate(date))
  const chartLine = linePath(chartValues)
  const chartArea = `${chartLine} L760 230 L0 230 Z`
  const chartMax = Math.max(...chartValues, 1)
  const windowRevenue = chartValues.reduce((total, value) => total + value, 0)

  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const booking of bookings) {
      const label = statusLabel(booking.status)
      counts.set(label, (counts.get(label) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [bookings])

  const statusLegend = statusCounts.map(([label, count]) => ({
    label,
    count,
    color: statusColor(label),
    percent: bookings.length ? Math.round((count / bookings.length) * 100) : 0,
  }))
  const donutBackground = bookingDonutBackground(statusLegend, bookings.length)

  const topBusiness = useMemo(() => {
    const totals = new Map<string, number>()
    for (const booking of bookings) {
      const name = booking.business?.name || "Unknown business"
      totals.set(name, (totals.get(name) ?? 0) + Number(booking.totalPrice ?? 0))
    }
    return [...totals.entries()].sort((a, b) => b[1] - a[1])[0] ?? null
  }, [bookings])

  const averageBookingValue = bookings.length ? windowRevenue / bookings.length : 0
  const revenueTarget = Number(metrics?.revenueMTD ?? 0)
  const revenueShare = revenueTarget > 0 ? Math.min(100, Math.round((windowRevenue / revenueTarget) * 100)) : 0

  const filteredBookings = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return bookings

    return bookings.filter((booking) => [
      booking.id,
      booking.customer?.firstName,
      booking.customer?.lastName,
      booking.business?.name,
      booking.service?.name,
      booking.status,
    ].some((value) => value?.toLowerCase().includes(query)))
  }, [bookings, search])

  function showActionError(actionError: unknown, title: string) {
    toast.error(title, { description: errorMessage(actionError) })
  }

  const loadUserSettings = useCallback(async (refresh = false) => {
    if (settingsLoadedRef.current && !refresh) return
    settingsLoadedRef.current = true
    setSettingsLoading(true)
    try {
      const settings = await getAdminSettings()
      const explicitTheme = getExplicitThemePreference()
      const effectiveTheme = explicitTheme ?? settings.appearance.theme
      setUserSettings({
        ...settings,
        appearance: { ...settings.appearance, theme: effectiveTheme },
      })
      setRange(settings.dashboard.defaultRange)
      setPageSize(settings.dashboard.pageSize)
      if (!explicitTheme && effectiveTheme !== themePreference) setTheme(effectiveTheme)
    } catch (settingsError) {
      showActionError(settingsError, "Couldn't load settings")
    } finally {
      setSettingsLoading(false)
    }
  }, [setTheme, themePreference])

  useEffect(() => {
    const timeout = window.setTimeout(() => { void loadUserSettings() }, 0)
    return () => window.clearTimeout(timeout)
  }, [loadUserSettings])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const explicitTheme = getExplicitThemePreference()
      if (!explicitTheme) return
      setUserSettings((current) => current.appearance.theme === explicitTheme
        ? current
        : { ...current, appearance: { ...current.appearance, theme: explicitTheme } })
    }, 0)
    return () => window.clearTimeout(timeout)
  }, [themePreference])

  async function saveUserSettings() {
    setSettingsLoading(true)
    try {
      const updated = await updateAdminSettings(userSettings)
      setUserSettings(updated)
      setRange(updated.dashboard.defaultRange)
      setPageSize(updated.dashboard.pageSize)
      setTheme(updated.appearance.theme)
      toast.success("Settings saved")
    } catch (settingsError) {
      showActionError(settingsError, "Couldn't save settings")
    } finally {
      setSettingsLoading(false)
    }
  }

  async function handleAvatarFile(file: File | null) {
    if (!file) return
    setActionLoading("avatar")
    try {
      const result = await uploadAdminAvatar(file)
      setData((current) => current.profile ? {
        ...current,
        profile: { ...current.profile, avatarUrl: result.avatarUrl },
      } : current)
      setAvatarFile(null)
      toast.success("Profile photo updated")
    } catch (avatarError) {
      showActionError(avatarError, "Couldn't upload photo")
    } finally {
      setActionLoading(null)
    }
  }

  function handleNotifications() {
    if (notifications.length === 0) {
      toast.info("You're all caught up", { description: "There are no unread notifications." })
      return
    }
    setNotificationsOpen((open) => !open)
  }

  async function markNotice(notification: AdminNotification) {
    setActionLoading(notification.id)
    try {
      await markAdminNotificationRead(notification.id)
      setData((current) => ({ ...current, notifications: current.notifications.filter((item) => item.id !== notification.id) }))
      toast.success("Notification marked as read")
      if (notifications.length === 1) setNotificationsOpen(false)
    } catch (markError) {
      showActionError(markError, "Couldn't update notification")
    } finally {
      setActionLoading(null)
    }
  }

  async function markAllRead() {
    setActionLoading("notifications")
    try {
      await markAllAdminNotificationsRead()
      setData((current) => ({ ...current, notifications: [] }))
      setNotificationsOpen(false)
      toast.success("All notifications marked as read")
    } catch (markError) {
      showActionError(markError, "Couldn't update notifications")
    } finally {
      setActionLoading(null)
    }
  }

  async function reviewBusiness(business: AdminBusinessSummary, action: "APPROVE" | "REJECT") {
    setActionLoading(business.id)
    const loadingToast = toast.info(action === "APPROVE" ? "Approving business" : "Rejecting business", {
      description: business.name,
      duration: 0,
    })
    try {
      await verifyAdminBusiness(business.id, action)
      toast.success(action === "APPROVE" ? "Business approved" : "Business rejected", {
        description: business.name,
      })
      await loadData(true)
      if (dialog === "business" && selectedBusiness?.id === business.id) setDialog(null)
      if (active === "Businesses") await loadBusinesses(businessPage)
    } catch (reviewError) {
      showActionError(reviewError, "Couldn't review business")
    } finally {
      toast.dismiss(loadingToast)
      setActionLoading(null)
    }
  }

  function openProfile(tab: "profile" | "settings" = "profile") {
    setProfileForm({
      name: profile?.name ?? "",
      currentPassword: "",
      newPassword: "",
    })
    setProfileTab(tab)
    setActive("Profile")
    setDialog(null)
    void loadUserSettings()
  }

  function openHelpFeature(key: string) {
    setSelectedHelpFeature(HELP_FEATURES[key] ?? null)
    setDialog("help-feature")
  }

  async function openBookingDetail(booking: AdminBookingSummary) {
    setSelectedBooking({ ...booking } as AdminBookingDetail)
    setDialog("booking")
    setActionLoading("booking-detail")
    try {
      setSelectedBooking(await getAdminBookingDetail(booking.id))
    } catch (detailError) {
      showActionError(detailError, "Couldn't load booking details")
    } finally {
      setActionLoading(null)
    }
  }

  async function openBusinessDetail(business: AdminBusinessSummary) {
    setSelectedBusiness({ ...business } as AdminBusinessDetail)
    setDialog("business")
    setActionLoading("business-detail")
    try {
      setSelectedBusiness(await getAdminBusinessDetail(business.id))
    } catch (detailError) {
      showActionError(detailError, "Couldn't load business details")
    } finally {
      setActionLoading(null)
    }
  }

  function openCreate(role: UserRole, locked = false) {
    setCreateRole(role)
    setCreateRoleLocked(locked)
    setCreateForm({ email: "", password: "", firstName: "", lastName: "", phone: "" })
    setShowCreatePassword(false)
    setDialog("create")
  }

  async function loadUsers(page = userPage, overrides: Partial<UserFilterState> = {}) {
    const filters = { ...userFilters, ...overrides }
    const activeFilterCount = Number(Boolean(filters.q.trim())) + Number(Boolean(filters.role))

    if (userLoadingToastRef.current !== null) toast.dismiss(userLoadingToastRef.current)
    userLoadingToastRef.current = toast.info("Loading users", {
      description: activeFilterCount
        ? `Applying ${activeFilterCount} filter${activeFilterCount === 1 ? "" : "s"} to the account directory.`
        : `Fetching page ${page} of the account directory.`,
      duration: 0,
    })
    setFeatureLoading("users-screen")
    try {
      const result = await listAdminUsers({
        q: filters.q || undefined,
        role: filters.role || undefined,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
        page,
        limit: pageSize,
      })
      setUsers(result.data)
      setUserMeta({ page: result.meta.page, total: result.meta.total, totalPages: result.meta.totalPages })
      setUserPage(page)
    } catch (userError) {
      showActionError(userError, "Couldn't load users")
    } finally {
      if (userLoadingToastRef.current !== null) {
        toast.dismiss(userLoadingToastRef.current)
        userLoadingToastRef.current = null
      }
      setFeatureLoading(null)
    }
  }

  function applyUserFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setUserPage(1)
    void loadUsers(1)
  }

  function clearUserFilters() {
    setUserPage(1)
    setUserFilters(EMPTY_USER_FILTERS)
    void loadUsers(1, EMPTY_USER_FILTERS)
  }

  async function refreshUserDirectory() {
    if (active === "Customers") {
      setCustomerPage(1)
      await loadCustomers(1)
    } else {
      setUserPage(1)
      await loadUsers(1)
    }
    await loadData(true)
  }

  async function loadCustomers(page = customerPage, overrides: Partial<CustomerFilterState> = {}) {
    const filters = { ...customerFilters, ...overrides }

    if (customerLoadingToastRef.current !== null) toast.dismiss(customerLoadingToastRef.current)
    customerLoadingToastRef.current = toast.info("Loading customers", {
      description: filters.q.trim()
        ? `Searching the customer directory for "${filters.q.trim()}".`
        : `Fetching page ${page} of the customer directory.`,
      duration: 0,
    })
    setFeatureLoading("customers-screen")
    try {
      const result = await listAdminCustomers({
        q: filters.q || undefined,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
        page,
        limit: pageSize,
      })
      setCustomers(result.data)
      setCustomerMeta({ page: result.meta.page, total: result.meta.total, totalPages: result.meta.totalPages })
      setCustomerPage(page)
    } catch (customerError) {
      showActionError(customerError, "Couldn't load customers")
    } finally {
      if (customerLoadingToastRef.current !== null) {
        toast.dismiss(customerLoadingToastRef.current)
        customerLoadingToastRef.current = null
      }
      setFeatureLoading(null)
    }
  }

  function applyCustomerFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setCustomerPage(1)
    void loadCustomers(1)
  }

  function clearCustomerFilters() {
    setCustomerPage(1)
    setCustomerFilters(EMPTY_CUSTOMER_FILTERS)
    void loadCustomers(1, EMPTY_CUSTOMER_FILTERS)
  }

  async function loadBookings(page = bookingPage, overrides: Partial<BookingFilterState> = {}) {
    const filters = { ...bookingFilters, ...overrides }
    const filterCount = Object.values(filters).filter((value) => value.trim().length > 0).length

    if (bookingLoadingToastRef.current !== null) toast.dismiss(bookingLoadingToastRef.current)
    bookingLoadingToastRef.current = toast.info("Loading bookings", {
      description: filterCount
        ? `Applying ${filterCount} filter${filterCount === 1 ? "" : "s"} to the booking ledger.`
        : `Fetching page ${page} of the booking ledger.`,
      duration: 0,
    })
    setFeatureLoading("bookings-screen")
    try {
      const result = await listAdminBookings({
        date: filters.date || undefined,
        status: filters.status || undefined,
        from: filters.date ? undefined : filters.from || undefined,
        to: filters.date ? undefined : filters.to || undefined,
        page,
        limit: pageSize,
      })
      setBookingDirectory(result.data)
      setBookingMeta({ page: result.meta.page, total: result.meta.total, totalPages: result.meta.totalPages })
      setBookingPage(page)
    } catch (bookingError) {
      showActionError(bookingError, "Couldn't load bookings")
    } finally {
      if (bookingLoadingToastRef.current !== null) {
        toast.dismiss(bookingLoadingToastRef.current)
        bookingLoadingToastRef.current = null
      }
      setFeatureLoading(null)
    }
  }

  function applyBookingFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBookingPage(1)
    void loadBookings(1)
  }

  function clearBookingFilters() {
    setBookingPage(1)
    setBookingFilters(EMPTY_BOOKING_FILTERS)
    void loadBookings(1, EMPTY_BOOKING_FILTERS)
  }

  async function loadBusinesses(page = businessPage, overrides: Partial<BusinessFilterState> = {}) {
    const filters = { ...businessFilters, ...overrides }
    const filterCount = [filters.q.trim(), filters.status, filters.isActive].filter(Boolean).length

    if (businessLoadingToastRef.current !== null) toast.dismiss(businessLoadingToastRef.current)
    businessLoadingToastRef.current = toast.info("Loading businesses", {
      description: filterCount
        ? `Applying ${filterCount} filter${filterCount === 1 ? "" : "s"} to the business directory.`
        : `Fetching page ${page} of the business directory.`,
      duration: 0,
    })
    setFeatureLoading("businesses-screen")
    try {
      const result = await listAdminBusinesses({
        q: filters.q || undefined,
        status: filters.status || undefined,
        isActive: filters.isActive || undefined,
        page,
        limit: pageSize,
      })
      setBusinesses(result.data)
      setBusinessMeta({ page: result.meta.page, total: result.meta.total, totalPages: result.meta.totalPages })
      setBusinessPage(page)
    } catch (businessError) {
      showActionError(businessError, "Couldn't load businesses")
    } finally {
      if (businessLoadingToastRef.current !== null) {
        toast.dismiss(businessLoadingToastRef.current)
        businessLoadingToastRef.current = null
      }
      setFeatureLoading(null)
    }
  }

  function applyBusinessFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusinessPage(1)
    void loadBusinesses(1)
  }

  function clearBusinessFilters() {
    setBusinessPage(1)
    setBusinessFilters(EMPTY_BUSINESS_FILTERS)
    void loadBusinesses(1, EMPTY_BUSINESS_FILTERS)
  }

  async function loadActivity(page = activityPage, overrides: Partial<ActivityFilterState> = {}) {
    const filters = { ...activityFilters, ...overrides }
    const activeFilterCount = Object.values(filters).filter((value) => value.trim().length > 0).length

    if (activityLoadingToastRef.current !== null) toast.dismiss(activityLoadingToastRef.current)
    activityLoadingToastRef.current = toast.info("Loading activity", {
      description: activeFilterCount
        ? `Applying ${activeFilterCount} filter${activeFilterCount === 1 ? "" : "s"} to the activity ledger.`
        : `Fetching page ${page} of the activity ledger.`,
      duration: 0,
    })
    setFeatureLoading("activity")
    try {
      const result = await listAdminActivity({
        q: filters.q || undefined,
        status: filters.status || undefined,
        source: filters.source || undefined,
        from: filters.from || undefined,
        to: filters.to || undefined,
        page,
        limit: ACTIVITY_PAGE_SIZE,
      })
      setActivity(result.data)
      setActivityMeta({ page: result.meta.page, total: result.meta.total, totalPages: result.meta.totalPages })
      setActivityPage(page)
    } catch (featureError) {
      showActionError(featureError, "Couldn't load activity")
    } finally {
      if (activityLoadingToastRef.current !== null) {
        toast.dismiss(activityLoadingToastRef.current)
        activityLoadingToastRef.current = null
      }
      setFeatureLoading(null)
    }
  }

  function applyActivityFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setActivityPage(1)
    void loadActivity(1)
  }

  function clearActivityFilters() {
    setActivityPage(1)
    setActivityFilters(EMPTY_ACTIVITY_FILTERS)
    void loadActivity(1, EMPTY_ACTIVITY_FILTERS)
  }

  async function loadAudit(page = auditPage, overrides: Partial<AuditFilterState> = {}) {
    const filters = { ...auditFilters, ...overrides }
    const activeFilterCount = Object.values(filters).filter((value) => value.trim().length > 0).length

    if (auditLoadingToastRef.current !== null) toast.dismiss(auditLoadingToastRef.current)
    auditLoadingToastRef.current = toast.info("Loading audit log", {
      description: activeFilterCount
        ? `Applying ${activeFilterCount} filter${activeFilterCount === 1 ? "" : "s"} to the audit trail.`
        : `Fetching page ${page} of the audit trail.`,
      duration: 0,
    })
    setFeatureLoading("audit")
    try {
      const result = await getAuditLog({
        action: filters.action || undefined,
        entity: filters.entity || undefined,
        actorId: filters.actorId || undefined,
        from: filters.from || undefined,
        to: filters.to || undefined,
        page,
        limit: AUDIT_PAGE_SIZE,
      })
      setAuditLogs(result.data)
      setAuditMeta({ page: result.meta.page, total: result.meta.total, totalPages: result.meta.totalPages })
      setAuditPage(page)
    } catch (auditError) {
      showActionError(auditError, "Couldn't load audit log")
    } finally {
      if (auditLoadingToastRef.current !== null) {
        toast.dismiss(auditLoadingToastRef.current)
        auditLoadingToastRef.current = null
      }
      setFeatureLoading(null)
    }
  }

  function applyAuditFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAuditPage(1)
    void loadAudit(1)
  }

  function clearAuditFilters() {
    setAuditPage(1)
    setAuditFilters(EMPTY_AUDIT_FILTERS)
    void loadAudit(1, EMPTY_AUDIT_FILTERS)
  }

  async function loadReviews(page = reviewPage, overrides: Partial<ReviewFilterState> = {}) {
    const filters = { ...reviewFilters, ...overrides }
    const activeFilterCount = Object.values(filters).filter((value) => value.trim().length > 0).length

    if (reviewLoadingToastRef.current !== null) toast.dismiss(reviewLoadingToastRef.current)
    reviewLoadingToastRef.current = toast.info("Loading reviews", {
      description: activeFilterCount
        ? `Applying ${activeFilterCount} filter${activeFilterCount === 1 ? "" : "s"} to the review queue.`
        : `Fetching page ${page} of the review queue.`,
      duration: 0,
    })
    setFeatureLoading("reviews-screen")
    try {
      const result = await listAdminReviews({
        q: filters.q.trim() || undefined,
        isHidden: filters.visibility === "hidden" ? true : filters.visibility === "visible" ? false : undefined,
        minRating: filters.minRating ? Number(filters.minRating) : undefined,
        maxRating: filters.maxRating ? Number(filters.maxRating) : undefined,
        page,
        limit: REVIEW_PAGE_SIZE,
      })
      setReviews(result.data)
      setReviewMeta({ page: result.meta.page, total: result.meta.total, totalPages: result.meta.totalPages })
      setReviewPage(page)
    } catch (reviewError) {
      showActionError(reviewError, "Couldn't load reviews")
    } finally {
      if (reviewLoadingToastRef.current !== null) {
        toast.dismiss(reviewLoadingToastRef.current)
        reviewLoadingToastRef.current = null
      }
      setFeatureLoading(null)
    }
  }

  function applyReviewFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setReviewPage(1)
    void loadReviews(1)
  }

  function clearReviewFilters() {
    setReviewPage(1)
    setReviewFilters(EMPTY_REVIEW_FILTERS)
    void loadReviews(1, EMPTY_REVIEW_FILTERS)
  }

  async function loadReports(page = reportPage, overrides: Partial<ReportFilterState> = {}) {
    const filters = { ...reportFilters, ...overrides }
    const activeFilterCount = Number(Boolean(filters.status)) + Number(Boolean(filters.type))

    if (reportLoadingToastRef.current !== null) toast.dismiss(reportLoadingToastRef.current)
    reportLoadingToastRef.current = toast.info("Loading reports", {
      description: activeFilterCount
        ? `Applying ${activeFilterCount} filter${activeFilterCount === 1 ? "" : "s"} to export jobs.`
        : `Fetching page ${page} of export jobs.`,
      duration: 0,
    })
    setFeatureLoading("reports-screen")
    try {
      const result = await listAdminReportJobs({
        status: filters.status || undefined,
        type: filters.type || undefined,
        page,
        limit: REPORT_PAGE_SIZE,
      })
      setReportJobs(result.data)
      setReportMeta({ page: result.meta.page, total: result.meta.total, totalPages: result.meta.totalPages })
      setReportPage(page)
    } catch (reportError) {
      showActionError(reportError, "Couldn't load reports")
    } finally {
      if (reportLoadingToastRef.current !== null) {
        toast.dismiss(reportLoadingToastRef.current)
        reportLoadingToastRef.current = null
      }
      setFeatureLoading(null)
    }
  }

  function applyReportFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setReportPage(1)
    void loadReports(1)
  }

  function clearReportFilters() {
    setReportPage(1)
    setReportFilters(EMPTY_REPORT_FILTERS)
    void loadReports(1, EMPTY_REPORT_FILTERS)
  }

  async function loadPayments(page = paymentPage) {
    if (paymentLoadingToastRef.current !== null) toast.dismiss(paymentLoadingToastRef.current)
    paymentLoadingToastRef.current = toast.info("Loading payments", {
      description: `Fetching page ${page} of the payment ledger.`,
      duration: 0,
    })
    setFeatureLoading("payments-screen")
    try {
      const { from, to } = rangeInfo(range)
      const result = await listAdminPayments({
        from,
        to,
        page,
        limit: PAYMENT_PAGE_SIZE,
        status: paymentStatusFilter || undefined,
        method: paymentMethodFilter || undefined,
        q: paymentQuery.trim() || undefined,
      })
      setPayments(result.data)
      setPaymentMeta({ page: result.meta.page, total: result.meta.total, totalPages: result.meta.totalPages })
      setPaymentSummary(result.summary)
      setPaymentPage(page)
    } catch (paymentError) {
      showActionError(paymentError, "Couldn't load payments")
    } finally {
      if (paymentLoadingToastRef.current !== null) {
        toast.dismiss(paymentLoadingToastRef.current)
        paymentLoadingToastRef.current = null
      }
      setFeatureLoading(null)
    }
  }

  async function openPayment(payment: AdminPaymentSummary) {
    setActionLoading(payment.id)
    try {
      setSelectedPayment(await getAdminPayment(payment.id))
      setDialog("payment")
    } catch (paymentError) {
      showActionError(paymentError, "Couldn't load payment details")
    } finally {
      setActionLoading(null)
    }
  }

  function handleNav(label: string) {
    setMenuOpen(false)
    setActive(label)

    if (label === "Overview" || label === "Notifications" || label === "Activity" || label === "Audit log" || label === "Payments" || label === "Users" || label === "Customers" || label === "Bookings" || label === "Businesses" || label === "Reviews" || label === "Reports") setDialog(null)
    else if (label === "Profile") openProfile()
    else if (label === "Help") setDialog(null)

    if (label === "Users") {
      setUserPage(1)
      void loadUsers(1)
    }
    if (label === "Customers") {
      setCustomerPage(1)
      void loadCustomers(1)
    }
    if (label === "Bookings") {
      setBookingPage(1)
      void loadBookings(1)
    }
    if (label === "Businesses") {
      setBusinessPage(1)
      void loadBusinesses(1)
    }
    if (label === "Activity") {
      setActivityPage(1)
      void loadActivity(1)
    }
    if (label === "Audit log") {
      setAuditPage(1)
      void loadAudit(1)
    }
    if (label === "Payments") {
      setPaymentPage(1)
      void loadPayments(1)
    }
    if (label === "Reviews") {
      setReviewPage(1)
      void loadReviews(1)
    }
    if (label === "Reports") {
      setReportPage(1)
      void loadReports(1)
    }
  }

  async function submitCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { email, password, firstName, lastName, phone } = createForm
    if (!email || !password || !firstName || !lastName) {
      toast.warn("Missing details", { description: "Email, password, first name, and last name are required." })
      return
    }

    const role = createRoleLocked ? "CUSTOMER" : createRole
    const loadingToast = toast.info(`Creating ${userRoleLabel(role)} account`, {
      description: email,
      duration: 0,
    })
    setActionLoading("create")
    try {
      const created = await createAdminUser({
        email,
        password,
        firstName,
        lastName,
        ...(phone ? { phone } : {}),
        role,
      })
      toast.success(`${userRoleLabel(role)} account created`, {
        description: created.email,
      })
      setDialog(null)
      setShowCreatePassword(false)
      await loadData(true)
      if (active === "Users") await loadUsers(userPage)
      if (active === "Customers") await loadCustomers(customerPage)
      if (active === "Businesses") await loadBusinesses(businessPage)
    } catch (createError) {
      showActionError(createError, "Couldn't create account")
    } finally {
      toast.dismiss(loadingToast)
      setActionLoading(null)
    }
  }

  async function submitSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = profileForm.name.trim()
    const currentPassword = profileForm.currentPassword
    const newPassword = profileForm.newPassword
    if (Boolean(currentPassword) !== Boolean(newPassword)) {
      toast.warn("Password details incomplete", { description: "Enter both the current and new password." })
      return
    }

    const input = {
      ...(name ? { name } : {}),
      ...(currentPassword ? { currentPassword } : {}),
      ...(newPassword ? { newPassword } : {}),
    }
    if (!Object.keys(input).length) {
      toast.info("No changes to save")
      return
    }

    setActionLoading("settings")
    try {
      const updated = await updateAdminProfile(input)
      setData((current) => ({ ...current, profile: updated }))
      setProfileForm((current) => ({ ...current, currentPassword: "", newPassword: "" }))
      toast.success("Settings saved")
    } catch (settingsError) {
      showActionError(settingsError, "Couldn't save settings")
    } finally {
      setActionLoading(null)
    }
  }

  async function submitReport() {
    setActionLoading("report")
    try {
      const { from, to } = rangeInfo(range)
      const job = await generateAdminReport({ from, to, type: reportType })
      setReportJob(job)
      toast.success("Report generated", {
        description: job.downloadUrl
          ? `${job.rowcount ?? 0} row${job.rowcount === 1 ? "" : "s"} ready to download.`
          : `Job ${job.jobId} is ${job.status.toLowerCase()}.`,
      })
      if (active === "Reports") await loadReports(1)
    } catch (error) {
      showActionError(error, "Couldn't export report")
    } finally {
      setActionLoading(null)
    }
  }

  async function checkReportJob(job: AdminReportJob) {
    setActionLoading(job.jobId)
    try {
      const updated = await getAdminReportStatus(job.jobId)
      setReportJob(updated)
      setReportJobs((current) => current.map((item) => item.jobId === updated.jobId ? updated : item))
      toast.success("Report status refreshed", {
        description: updated.downloadUrl ? "The download is ready." : `Job is ${updated.status.toLowerCase()}.`,
      })
    } catch (reportError) {
      showActionError(reportError, "Couldn't check report status")
    } finally {
      setActionLoading(null)
    }
  }

  async function toggleReview(review: AdminReview) {
    if (!review.isHidden) {
      const reason = window.prompt("Reason for hiding this review", "Policy violation")
      if (!reason?.trim()) return
      setActionLoading(review.id)
      try {
        await hideAdminReview(review.id, reason.trim())
        setReviews((current) => current.map((item) => item.id === review.id ? { ...item, isHidden: true, hiddenReason: reason.trim() } : item))
        toast.success("Review hidden")
        if (active === "Reviews") await loadReviews(reviewPage)
      } catch (reviewError) {
        showActionError(reviewError, "Couldn't hide review")
      } finally {
        setActionLoading(null)
      }
      return
    }

    setActionLoading(review.id)
    try {
      await unhideAdminReview(review.id)
      setReviews((current) => current.map((item) => item.id === review.id ? { ...item, isHidden: false, hiddenReason: null } : item))
      toast.success("Review restored")
      if (active === "Reviews") await loadReviews(reviewPage)
    } catch (reviewError) {
      showActionError(reviewError, "Couldn't restore review")
    } finally {
      setActionLoading(null)
    }
  }

  async function deleteReview(review: AdminReview) {
    if (!window.confirm("Permanently delete this review?")) return
    setActionLoading(review.id)
    try {
      await deleteAdminReview(review.id)
      setReviews((current) => current.filter((item) => item.id !== review.id))
      toast.success("Review deleted")
      if (active === "Reviews") await loadReviews(reviewPage)
    } catch (reviewError) {
      showActionError(reviewError, "Couldn't delete review")
    } finally {
      setActionLoading(null)
    }
  }

  async function openUserDetail(user: AdminUserSummary) {
    setSelectedUser({ ...user } as AdminUserDetail)
    setDialog("user-detail")
    setActionLoading("user-detail")
    try {
      setSelectedUser(await getAdminUser(user.id))
    } catch (detailError) {
      showActionError(detailError, "Couldn't load user details")
    } finally {
      setActionLoading(null)
    }
  }

  function openUserEdit(user: AdminUserSummary) {
    setSelectedUser({ ...user } as AdminUserDetail)
    setUserEditForm({
      firstName: user.customer?.firstName ?? "",
      lastName: user.customer?.lastName ?? "",
      phone: user.customer?.phone ?? "",
      role: user.role,
    })
    setDialog("user-edit")
  }

  function requestUserDeactivation(user: AdminUserSummary) {
    if (isOwnAccount(user, profile)) {
      toast.error("Can't deactivate your own account", { description: "Ask another administrator to deactivate it." })
      return
    }
    setSelectedUser({ ...user } as AdminUserDetail)
    setUserReason("")
    setDialog("deactivate-user")
  }

  async function activateUser(user: AdminUserSummary) {
    setActionLoading(user.id)
    try {
      await activateAdminUser(user.id)
      setSelectedUser((current) => current?.id === user.id ? { ...current, isActive: true } : current)
      toast.success("User activated", { description: user.email })
      await refreshUserDirectory()
    } catch (userError) {
      showActionError(userError, "Couldn't activate user")
    } finally {
      setActionLoading(null)
    }
  }

  async function confirmUserDeactivation() {
    if (!selectedUser) return
    if (isOwnAccount(selectedUser, profile)) {
      toast.error("Can't deactivate your own account", { description: "Ask another administrator to deactivate it." })
      setDialog(null)
      return
    }
    setActionLoading(selectedUser.id)
    try {
      const result = await deactivateAdminUser(selectedUser.id, userReason.trim() || "Administrative action")
      toast.success("User deactivated", {
        description: result.bookingsCancelled
          ? `${result.bookingsCancelled} future booking${result.bookingsCancelled === 1 ? "" : "s"} cancelled.`
          : result.message,
      })
      setDialog(null)
      await refreshUserDirectory()
    } catch (userError) {
      showActionError(userError, "Couldn't deactivate user")
    } finally {
      setActionLoading(null)
    }
  }

  async function submitUserEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedUser) return

    const firstName = userEditForm.firstName.trim()
    const lastName = userEditForm.lastName.trim()
    const phone = userEditForm.phone.trim()
    if (!firstName && !lastName && !phone && userEditForm.role === selectedUser.role) {
      toast.info("No changes to save")
      setDialog(null)
      return
    }

    setActionLoading(selectedUser.id)
    try {
      await updateAdminUser(selectedUser.id, {
        ...(firstName ? { firstName } : {}),
        ...(lastName ? { lastName } : {}),
        ...(phone ? { phone } : {}),
        role: userEditForm.role,
      })
      toast.success("User updated", { description: selectedUser.email })
      setDialog(null)
      await refreshUserDirectory()
    } catch (userError) {
      showActionError(userError, "Couldn't update user")
    } finally {
      setActionLoading(null)
    }
  }

  async function deactivateBusiness(business: AdminBusinessSummary) {
    const reason = window.prompt("Reason for deactivating this business", "Administrative action")
    if (!reason?.trim()) return
    setActionLoading(business.id)
    try {
      await deactivateAdminBusiness(business.id, reason.trim())
      toast.success("Business deactivated")
      await loadData(true)
      if (dialog === "business" && selectedBusiness?.id === business.id) setDialog(null)
      if (active === "Businesses") await loadBusinesses(businessPage)
    } catch (businessError) {
      showActionError(businessError, "Couldn't deactivate business")
    } finally {
      setActionLoading(null)
    }
  }

  async function cancelBooking(booking: AdminBookingSummary) {
    if (booking.status === "CANCELLED") {
      toast.warn("Already cancelled", { description: "This booking has already been cancelled." })
      return
    }
    const reason = window.prompt("Reason for cancelling this booking", "Administrative action")
    if (!reason?.trim()) return
    setActionLoading(booking.id)
    try {
      await cancelAdminBooking(booking.id, reason.trim())
      toast.success("Booking cancelled")
      await loadData(true)
      if (active === "Bookings") await loadBookings(bookingPage)
    } catch (bookingError) {
      showActionError(bookingError, "Couldn't cancel booking")
    } finally {
      setActionLoading(null)
    }
  }

  async function refundPayment(paymentId: string) {
    const reason = window.prompt("Reason for refunding this payment", "Customer request")
    if (!reason?.trim()) return
    setActionLoading(paymentId)
    try {
      const result = await refundAdminPayment(paymentId, { reason: reason.trim() })
      toast.success("Refund processed")
      setSelectedBooking((current) => current ? { ...current, payment: current.payment ? { ...current.payment, status: result.status } : current.payment } : current)
      await loadData(true)
      if (active === "Bookings") await loadBookings(bookingPage)
    } catch (paymentError) {
      showActionError(paymentError, "Couldn't process refund")
    } finally {
      setActionLoading(null)
    }
  }

  async function submitRefund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedPayment) return
    if (!refundForm.reason.trim()) {
      toast.warn("Reason required", { description: "Add a reason before processing this refund." })
      return
    }

    const amountCents = refundForm.amountCents.trim() ? Number(refundForm.amountCents) : undefined
    const maximumCents = Math.round(Number(selectedPayment.amount) * 100)
    if (amountCents !== undefined && (!Number.isInteger(amountCents) || amountCents < 1 || amountCents > maximumCents)) {
      toast.warn("Invalid refund amount", { description: `Enter a whole amount between 1 and ${maximumCents} cents.` })
      return
    }

    setActionLoading(selectedPayment.id)
    try {
      const result = await refundAdminPayment(selectedPayment.id, {
        reason: refundForm.reason.trim(),
        ...(amountCents !== undefined ? { amountCents } : {}),
      })
      toast.success("Refund processed", { description: `Refund ${result.refundId.slice(0, 8).toUpperCase()} · ${formatCurrency(result.amount / 100)}` })
      setDialog(null)
      setSelectedPayment(null)
      setRefundForm({ reason: "", amountCents: "" })
      await loadPayments(paymentPage)
      await loadData(true)
    } catch (paymentError) {
      showActionError(paymentError, "Couldn't process refund")
    } finally {
      setActionLoading(null)
    }
  }

  async function signOut() {
    clearSession()
    toast.success("Signed out", { description: "You can sign in again anytime." })
    navigate("/login", { replace: true })
  }

  return (
    <div className={`app-shell ${dialog ? "dialog-open" : ""} ${userSettings.appearance.density === "compact" ? "compact-density" : ""}`}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="ambient ambient-three" />
      <div className="particle p1" />
      <div className="particle p2" />
      <div className="particle p3" />
      <div className="particle p4" />

      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="sidebar-glow" />
        <div className="sidebar-head">
          <Link className="admin-header-brand" href="/" aria-label="Lumina home"><LuminaSvg /></Link>
          <button className="mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><Icon name="close" /></button>
        </div>
        <p className="nav-label">Workspace</p>
        <nav>
          {workspaceNav.map(([icon, label]) => (
            <button
              key={label}
              onClick={() => handleNav(label)}
              className={`nav-link ${active === label ? "active" : ""}`}
            >
              <span className="nav-icon"><Icon name={icon} size={18} /></span>
              {label}
              {active === label && <i />}
            </button>
          ))}
        </nav>
        <p className="nav-label lower">Management</p>
        <nav>
          {managementNav.map(([icon, label]) => (
            <button
              key={label}
              onClick={() => handleNav(label)}
              className={`nav-link ${active === label ? "active" : ""}`}
            >
              <span className="nav-icon"><Icon name={icon} size={18} /></span>
              {label}
              {label === "Businesses" && pendingCount > 0 && <b>{pendingCount}</b>}
              {active === label && <i />}
            </button>
          ))}
        </nav>
        <p className="nav-label lower">System</p>
        <nav>
          {systemNav.map(([icon, label]) => (
            <button
              key={label}
              onClick={() => handleNav(label)}
              className={`nav-link ${active === label ? "active" : ""}`}
            >
              <span className="nav-icon"><Icon name={icon} size={18} /></span>
              {label}
              {active === label && <i />}
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="user-card">
          <div className="avatar avatar-admin"><Image src={avatarSrc} alt={displayName} width={96} height={96} unoptimized /><span /></div>
          <div><strong>{displayName}</strong><span>{roleLabel}</span></div>
          <button onClick={() => setDialog("logout")} aria-label="Sign out"><Icon name="logout" size={17} /></button>
        </div>
      </aside>

      {menuOpen && (
        <button className="mobile-overlay" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />
      )}

      <main>
        <header>
          <button className="glass-button menu-button" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Icon name="menu" /></button>
          <div className="header-title"><span>Workspace / {active}</span><h1>{active === "Overview" ? "Dashboard" : active}</h1></div>
          <div className="header-tools">
            <label className="search-box"><Icon name="search" size={17} /><input ref={searchRef} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search bookings..." aria-label="Search bookings" /><kbd>⌘ K</kbd></label>
            <button className="date-button" onClick={() => setRange(range === "7 days" ? "30 days" : range === "30 days" ? "90 days" : "7 days")} aria-label="Change booking range"><Icon name="calendar" size={16} /><span>Last {range}</span><Icon name="chevron" size={13} /></button>
            <div className="notification-wrap">
              <button className="glass-button notification" onClick={handleNotifications} aria-label="Notifications">
                <Icon name="bell" size={18} />
                {notifications.length > 0 && <i />}
              </button>
              {notificationsOpen && notifications.length > 0 && (
                <div className="notification-popover">
                  <div className="notification-popover-head">
                    <strong>Unread notifications</strong>
                    <button onClick={() => void markAllRead()} disabled={actionLoading === "notifications"}>Mark all read</button>
                  </div>
                  {notifications.map((notification) => (
                    <button className="notice-row" key={notification.id} onClick={() => void markNotice(notification)} disabled={actionLoading === notification.id}>
                      <strong>{notification.title}</strong>
                      <span>{notification.body}</span>
                      <small>{timeAgo(notification.createdAt)}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <ThemeToggle className="glass-button theme-button btn-gradient-outline" />
            <button className="avatar avatar-header" onClick={() => openProfile()} aria-label="Open profile"><Image src={avatarSrc} alt={displayName} width={96} height={96} unoptimized /><span /></button>
          </div>
        </header>

        <div className="content">
          {!loading && error ? (
            <div className="admin-state admin-state-error">
              <span>{error}</span>
              <button onClick={() => void loadData(true)}>Retry</button>
            </div>
          ) : null}

          {active === "Notifications" ? (
            <section className="welcome notifications-screen">
              <div>
                <p><span /> NOTIFICATIONS</p>
                <h2>Unread admin notifications</h2>
                <h3>Review alerts across your <em>Lumina</em> workspace.</h3>
              </div>
              <div className="welcome-actions">
                <button className="secondary-button btn-gradient-outline" onClick={() => void markAllRead()} disabled={!notifications.length || actionLoading === "notifications"}>Mark all read</button>
              </div>
            </section>
          ) : null}

          {active === "Notifications" ? (
            <article className="glass-card notifications-card">
              <div className="card-header">
                <div><h3>Inbox</h3><p>{notifications.length} unread notification{notifications.length === 1 ? "" : "s"}</p></div>
              </div>
              <div className="admin-list">
                {notifications.length ? notifications.map((notification) => (
                  <button className="admin-list-row" key={notification.id} onClick={() => void markNotice(notification)} disabled={actionLoading === notification.id}>
                    <span><strong>{notification.title}</strong><small>{notification.body}</small></span>
                    <span>{notification.channel}</span>
                    <span>{timeAgo(notification.createdAt)}</span>
                    <span className={`status ${notification.status.toLowerCase()}`}><i />{statusLabel(notification.status)}</span>
                    <Icon name="chevron" size={15} />
                  </button>
                )) : <div className="admin-empty">You&apos;re all caught up. No unread notifications.</div>}
              </div>
            </article>
          ) : null}

          {active === "Activity" ? (
            <>
              <section className="welcome activity-screen">
                <div>
                  <p><span /> ACTIVITY</p>
                  <h2>Activity ledger</h2>
                  <h3>Track every <em>admin action</em> in one place.</h3>
                </div>
                <div className="welcome-actions">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadActivity(activityPage)} disabled={featureLoading === "activity"}>Refresh</button>
                </div>
              </section>
              <article className="glass-card activity-ledger-card">
                <div className="card-header">
                  <div><h3>Ledger</h3><p>{activityMeta.total} recorded entr{activityMeta.total === 1 ? "y" : "ies"}</p></div>
                </div>
                <form className="activity-filters" onSubmit={applyActivityFilters}>
                  <label className="activity-filter-field">
                    <span>Search</span>
                    <input
                      value={activityFilters.q}
                      onChange={(event) => setActivityFilters((current) => ({ ...current, q: event.target.value }))}
                      placeholder="Title, detail, or source"
                      maxLength={120}
                    />
                  </label>
                  <label className="activity-filter-field">
                    <span>Status</span>
                    <select
                      value={activityFilters.status}
                      onChange={(event) => setActivityFilters((current) => ({ ...current, status: event.target.value }))}
                    >
                      <option value="">All statuses</option>
                      <option value="success">Success</option>
                      <option value="failed">Failed</option>
                      <option value="warning">Warning</option>
                      <option value="info">Info</option>
                    </select>
                  </label>
                  <label className="activity-filter-field">
                    <span>Source</span>
                    <input
                      list="activity-sources"
                      value={activityFilters.source}
                      onChange={(event) => setActivityFilters((current) => ({ ...current, source: event.target.value }))}
                      placeholder="Any source"
                      maxLength={80}
                    />
                  </label>
                  <label className="activity-filter-field">
                    <span>From</span>
                    <input
                      type="date"
                      value={activityFilters.from}
                      onChange={(event) => setActivityFilters((current) => ({ ...current, from: event.target.value }))}
                    />
                  </label>
                  <label className="activity-filter-field">
                    <span>To</span>
                    <input
                      type="date"
                      value={activityFilters.to}
                      onChange={(event) => setActivityFilters((current) => ({ ...current, to: event.target.value }))}
                    />
                  </label>
                  <datalist id="activity-sources">
                    <option value="dashboard" />
                    <option value="admin" />
                    <option value="auth" />
                    <option value="payment" />
                    <option value="booking" />
                    <option value="business" />
                    <option value="review" />
                    <option value="notification" />
                    <option value="system" />
                  </datalist>
                  <div className="activity-filter-actions">
                    <button className="primary-button btn-gradient" type="submit" disabled={featureLoading === "activity"}>Apply</button>
                    <button className="secondary-button btn-gradient-outline" type="button" onClick={clearActivityFilters} disabled={!hasActivityFilters || featureLoading === "activity"}>Clear</button>
                  </div>
                </form>
                <div className="activity-list-head" aria-hidden="true">
                  <span>Event</span><span>Source</span><span>Status</span><span>When</span>
                </div>
                <div className="admin-list">
                  {activity.length ? activity.map((item, index) => (
                    <div className="admin-list-row" key={item.id ?? `${item.title}-${index}`}>
                      <span><strong>{item.title}</strong><small>{item.detail}</small></span>
                      <span>{item.source ?? "dashboard"}</span>
                      <span className={`status ${statusTone(item.status)}`}><i />{statusLabel(item.status)}</span>
                      <span>{timeAgo(item.createdAt)}</span>
                    </div>
                  )) : <div className="admin-empty">{hasActivityFilters ? "No activity matches these filters. Adjust or clear them to see more results." : "No activity logged yet."}</div>}
                </div>
                <div className="activity-pagination">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadActivity(activityPage - 1)} disabled={activityPage <= 1 || featureLoading === "activity"}>Previous</button>
                  <span>Page {activityPage} of {Math.max(activityMeta.totalPages, 1)}</span>
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadActivity(activityPage + 1)} disabled={activityPage >= activityMeta.totalPages || featureLoading === "activity"}>Next</button>
                </div>
              </article>
            </>
          ) : null}

          {active === "Audit log" ? (
            <>
              <section className="welcome activity-screen">
                <div>
                  <p><span /> AUDIT LOG</p>
                  <h2>Audit trail</h2>
                  <h3>Trace every <em>administrative change</em> with full context.</h3>
                </div>
                <div className="welcome-actions">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadAudit(auditPage)} disabled={featureLoading === "audit"}>Refresh</button>
                </div>
              </section>
              <article className="glass-card activity-ledger-card">
                <div className="card-header">
                  <div><h3>Audit trail</h3><p>{auditMeta.total} recorded entr{auditMeta.total === 1 ? "y" : "ies"}</p></div>
                </div>
                <form className="activity-filters" onSubmit={applyAuditFilters}>
                  <label className="activity-filter-field">
                    <span>Action</span>
                    <input
                      list="audit-actions"
                      value={auditFilters.action}
                      onChange={(event) => setAuditFilters((current) => ({ ...current, action: event.target.value }))}
                      placeholder="Any action"
                      maxLength={80}
                    />
                  </label>
                  <label className="activity-filter-field">
                    <span>Entity</span>
                    <input
                      list="audit-entities"
                      value={auditFilters.entity}
                      onChange={(event) => setAuditFilters((current) => ({ ...current, entity: event.target.value }))}
                      placeholder="Any entity"
                      maxLength={40}
                    />
                  </label>
                  <label className="activity-filter-field">
                    <span>Actor</span>
                    <input
                      value={auditFilters.actorId}
                      onChange={(event) => setAuditFilters((current) => ({ ...current, actorId: event.target.value }))}
                      placeholder="Actor ID"
                      maxLength={80}
                    />
                  </label>
                  <label className="activity-filter-field">
                    <span>From</span>
                    <input
                      type="date"
                      value={auditFilters.from}
                      onChange={(event) => setAuditFilters((current) => ({ ...current, from: event.target.value }))}
                    />
                  </label>
                  <label className="activity-filter-field">
                    <span>To</span>
                    <input
                      type="date"
                      value={auditFilters.to}
                      onChange={(event) => setAuditFilters((current) => ({ ...current, to: event.target.value }))}
                    />
                  </label>
                  <datalist id="audit-actions">
                    <option value="ADMIN_SETTINGS_UPDATED" />
                    <option value="ADMIN_PROFILE_UPDATED" />
                    <option value="ADMIN_AVATAR_UPLOADED" />
                    <option value="USER_CREATED" />
                    <option value="USER_UPDATED" />
                    <option value="USER_DEACTIVATED" />
                    <option value="BUSINESS_APPROVED" />
                    <option value="BUSINESS_REJECTED" />
                    <option value="BUSINESS_DEACTIVATED" />
                    <option value="BOOKING_CANCELLED_ADMIN" />
                    <option value="REVIEW_HIDDEN" />
                    <option value="REVIEW_UNHIDDEN" />
                    <option value="PAYMENT_REFUND" />
                    <option value="GDPR_EXPORT_REQUESTED" />
                    <option value="GDPR_EXPORT_COMPLETED" />
                    <option value="GDPR_ACCOUNT_ANONYMIZED" />
                  </datalist>
                  <datalist id="audit-entities">
                    <option value="USER" />
                    <option value="BUSINESS" />
                    <option value="BOOKING" />
                    <option value="REVIEW" />
                    <option value="Payment" />
                  </datalist>
                  <div className="activity-filter-actions">
                    <button className="primary-button btn-gradient" type="submit" disabled={featureLoading === "audit"}>Apply</button>
                    <button className="secondary-button btn-gradient-outline" type="button" onClick={clearAuditFilters} disabled={!hasAuditFilters || featureLoading === "audit"}>Clear</button>
                  </div>
                </form>
                <div className="activity-list-head" aria-hidden="true">
                  <span>Action</span><span>Entity</span><span>Actor</span><span>When</span>
                </div>
                <div className="admin-list">
                  {auditLogs.length ? auditLogs.map((entry, index) => (
                    <button
                      className="admin-list-row"
                      key={entry.id ?? `${entry.action}-${index}`}
                      onClick={() => { setSelectedAudit(entry); setDialog("audit-detail") }}
                      aria-label={`Open audit entry ${entry.action.replaceAll("_", " ")}`}
                    >
                      <span><strong>{entry.action.replaceAll("_", " ")}</strong><small>{entry.entityId ?? entry.entity ?? "Record"}</small></span>
                      <span>{entry.entityType ?? entry.entity ?? "Record"}</span>
                      <span title={entry.actorId ?? "System"}>{entry.actorId ? `${entry.actorId.slice(0, 8)}…` : "System"}</span>
                      <span>{timeAgo(entry.createdAt)}</span>
                    </button>
                  )) : <div className="admin-empty">{hasAuditFilters ? "No audit entries match these filters. Adjust or clear them to see more results." : "No audit entries logged yet."}</div>}
                </div>
                <div className="activity-pagination">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadAudit(auditPage - 1)} disabled={auditPage <= 1 || featureLoading === "audit"}>Previous</button>
                  <span>Page {auditPage} of {Math.max(auditMeta.totalPages, 1)}</span>
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadAudit(auditPage + 1)} disabled={auditPage >= auditMeta.totalPages || featureLoading === "audit"}>Next</button>
                </div>
              </article>
            </>
          ) : null}

          {active === "Reviews" ? (
            <>
              <section className="welcome reviews-screen">
                <div>
                  <p><span /> REVIEWS</p>
                  <h2>Review moderation</h2>
                  <h3>Keep customer feedback <em>fair, useful, and visible</em>.</h3>
                </div>
                <div className="welcome-actions">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadReviews(reviewPage)} disabled={featureLoading === "reviews-screen"}>Refresh</button>
                </div>
              </section>

              <section className="payments-stats reviews-stats">
                <article className="glass-card payment-stat">
                  <h3>Reviews</h3>
                  <strong>{formatNumber(reviewMeta.total)}</strong>
                  <small>Matching this filter</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Visible</h3>
                  <strong>{formatNumber(visibleReviewsOnPage)}</strong>
                  <small>On this page</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Hidden</h3>
                  <strong>{formatNumber(hiddenReviewsOnPage)}</strong>
                  <small>On this page</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Average rating</h3>
                  <strong>{reviews.length ? averageReviewRating.toFixed(1) : "—"}</strong>
                  <small>On this page</small>
                </article>
              </section>

              <article className="glass-card activity-ledger-card reviews-ledger-card">
                <div className="card-header">
                  <div><h3>Review queue</h3><p>{reviewMeta.total} matching review{reviewMeta.total === 1 ? "" : "s"}</p></div>
                </div>

                <form className="activity-filters review-filters" onSubmit={applyReviewFilters}>
                  <label className="activity-filter-field">
                    <span>Search</span>
                    <input
                      value={reviewFilters.q}
                      onChange={(event) => setReviewFilters((current) => ({ ...current, q: event.target.value }))}
                      placeholder="Customer, business, or comment"
                      maxLength={120}
                    />
                  </label>
                  <label className="activity-filter-field">
                    <span>Visibility</span>
                    <select value={reviewFilters.visibility} onChange={(event) => setReviewFilters((current) => ({ ...current, visibility: event.target.value as ReviewFilterState["visibility"] }))}>
                      <option value="">Any visibility</option>
                      <option value="visible">Visible</option>
                      <option value="hidden">Hidden</option>
                    </select>
                  </label>
                  <label className="activity-filter-field">
                    <span>Min rating</span>
                    <select value={reviewFilters.minRating} onChange={(event) => setReviewFilters((current) => ({ ...current, minRating: event.target.value }))}>
                      <option value="">Any</option>
                      {["1", "2", "3", "4", "5"].map((value) => <option key={value} value={value}>{value}</option>)}
                    </select>
                  </label>
                  <label className="activity-filter-field">
                    <span>Max rating</span>
                    <select value={reviewFilters.maxRating} onChange={(event) => setReviewFilters((current) => ({ ...current, maxRating: event.target.value }))}>
                      <option value="">Any</option>
                      {["1", "2", "3", "4", "5"].map((value) => <option key={value} value={value}>{value}</option>)}
                    </select>
                  </label>
                  <div className="activity-filter-actions">
                    <button className="primary-button btn-gradient" type="submit" disabled={featureLoading === "reviews-screen"}>Apply</button>
                    <button className="secondary-button btn-gradient-outline" type="button" onClick={clearReviewFilters} disabled={!hasReviewFilters || featureLoading === "reviews-screen"}>Clear</button>
                  </div>
                </form>

                <div className="review-list-head" aria-hidden="true">
                  <span>Review</span><span>Rating</span><span>Status</span><span>Date</span><span>Actions</span>
                </div>
                <div className="admin-list review-list">
                  {reviews.length ? reviews.map((review) => (
                    <div className="admin-list-row review-list-row" key={review.id}>
                      <span className="review-list-main">
                        <strong>{review.business?.name ?? "Review"}</strong>
                        <small>{reviewCustomerName(review)}{review.comment ? ` · ${review.comment}` : ""}</small>
                      </span>
                      <span className="review-rating"><strong>{review.rating ?? "—"}</strong><small>/ 5</small></span>
                      <span className="review-visibility">
                        <span className={`status ${review.isHidden ? "failed" : "success"}`}><i />{review.isHidden ? "Hidden" : "Visible"}</span>
                        {review.hiddenReason ? <small>{review.hiddenReason}</small> : null}
                      </span>
                      <span>{formatShortDate(review.createdAt)}</span>
                      <span className="admin-row-actions">
                        <button onClick={() => void toggleReview(review)} disabled={actionLoading === review.id}>{review.isHidden ? "Unhide" : "Hide"}</button>
                        <button className="reject" onClick={() => void deleteReview(review)} disabled={actionLoading === review.id} aria-label="Delete review"><Icon name="close" size={15} /></button>
                      </span>
                    </div>
                  )) : <div className="admin-empty">{hasReviewFilters ? "No reviews match these filters. Adjust or clear them to see more results." : "No reviews have been submitted yet."}</div>}
                </div>
                <div className="activity-pagination">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadReviews(reviewPage - 1)} disabled={reviewPage <= 1 || featureLoading === "reviews-screen"}>Previous</button>
                  <span>Page {reviewPage} of {Math.max(reviewMeta.totalPages, 1)}</span>
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadReviews(reviewPage + 1)} disabled={reviewPage >= reviewMeta.totalPages || featureLoading === "reviews-screen"}>Next</button>
                </div>
              </article>
            </>
          ) : null}

          {active === "Reports" ? (
            <>
              <section className="welcome reports-screen">
                <div>
                  <p><span /> REPORTS</p>
                  <h2>Export center</h2>
                  <h3>Build accurate <em>CSV reports</em> and track every export job.</h3>
                </div>
                <div className="welcome-actions">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadReports(reportPage)} disabled={featureLoading === "reports-screen"}>Refresh</button>
                </div>
              </section>

              <section className="payments-stats reports-stats">
                <article className="glass-card payment-stat">
                  <h3>Export jobs</h3>
                  <strong>{formatNumber(reportMeta.total)}</strong>
                  <small>Matching this filter</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Completed</h3>
                  <strong>{formatNumber(completedReportsOnPage)}</strong>
                  <small>On this page</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Processing</h3>
                  <strong>{formatNumber(processingReportsOnPage)}</strong>
                  <small>On this page</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Failed</h3>
                  <strong>{formatNumber(failedReportsOnPage)}</strong>
                  <small>On this page</small>
                </article>
              </section>

              <article className="glass-card activity-ledger-card report-builder-card">
                <div className="card-header">
                  <div><h3>Create export</h3><p>Last {range} · CSV download</p></div>
                </div>
                <div className="report-type-options" role="group" aria-label="Report type">
                  {REPORT_TYPE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={reportType === option.value ? "selected" : ""}
                      onClick={() => setReportType(option.value)}
                      aria-pressed={reportType === option.value}
                    >
                      <span className="report-type-icon"><Icon name={option.icon} size={18} /></span>
                      <span><strong>{option.label}</strong><small>{option.description}</small></span>
                      {reportType === option.value ? <span className="report-type-check"><Icon name="check" size={14} /></span> : null}
                    </button>
                  ))}
                </div>
                <div className="report-builder-foot">
                  <div>
                    <span>Date window</span>
                    <strong>{formatShortDate(reportWindow.from)} – {formatShortDate(reportWindow.to)}</strong>
                    <small>Reports can cover up to 90 days.</small>
                  </div>
                  <button className="primary-button btn-gradient" onClick={() => void submitReport()} disabled={actionLoading === "report"}>
                    {actionLoading === "report" ? "Generating…" : "Generate report"}
                  </button>
                </div>
              </article>

              <article className="glass-card activity-ledger-card reports-ledger-card">
                <div className="card-header">
                  <div><h3>Recent export jobs</h3><p>{reportMeta.total} job{reportMeta.total === 1 ? "" : "s"} recorded</p></div>
                </div>
                <form className="activity-filters report-filters" onSubmit={applyReportFilters}>
                  <label className="activity-filter-field">
                    <span>Status</span>
                    <select value={reportFilters.status} onChange={(event) => setReportFilters((current) => ({ ...current, status: event.target.value as ReportFilterState["status"] }))}>
                      <option value="">Any status</option>
                      <option value="PENDING">Pending</option>
                      <option value="PROCESSING">Processing</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="FAILED">Failed</option>
                    </select>
                  </label>
                  <label className="activity-filter-field">
                    <span>Report type</span>
                    <select value={reportFilters.type} onChange={(event) => setReportFilters((current) => ({ ...current, type: event.target.value as ReportFilterState["type"] }))}>
                      <option value="">Any type</option>
                      {REPORT_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </label>
                  <div className="activity-filter-actions">
                    <button className="primary-button btn-gradient" type="submit" disabled={featureLoading === "reports-screen"}>Apply</button>
                    <button className="secondary-button btn-gradient-outline" type="button" onClick={clearReportFilters} disabled={!hasReportFilters || featureLoading === "reports-screen"}>Clear</button>
                  </div>
                </form>

                <div className="report-list-head" aria-hidden="true">
                  <span>Report</span><span>Rows</span><span>Status</span><span>Created</span><span>Action</span>
                </div>
                <div className="admin-list report-list">
                  {reportJobs.length ? reportJobs.map((job) => (
                    <div className="admin-list-row report-list-row" key={job.jobId}>
                      <span className="report-list-main">
                        <strong>{reportTypeLabel(job.type)}</strong>
                        <small>{job.from && job.to ? `${job.from} → ${job.to}` : "Custom range"} · {job.jobId.slice(0, 8)}</small>
                      </span>
                      <span>{job.rowcount === null || job.rowcount === undefined ? "—" : formatNumber(job.rowcount)}</span>
                      <span className="report-status">
                        <span className={`status ${statusTone(job.status)}`}><i />{statusLabel(job.status)}</span>
                        {job.error ? <small>{job.error}</small> : null}
                      </span>
                      <span>{timeAgo(job.createdAt)}</span>
                      <span className="admin-row-actions">
                        {job.downloadUrl
                          ? <a className="report-download" href={job.downloadUrl} target="_blank" rel="noreferrer">Download</a>
                          : job.status === "FAILED"
                            ? <span className="report-unavailable">Unavailable</span>
                            : <button onClick={() => void checkReportJob(job)} disabled={actionLoading === job.jobId}>{actionLoading === job.jobId ? "Checking" : "Check"}</button>}
                      </span>
                    </div>
                  )) : <div className="admin-empty">{hasReportFilters ? "No export jobs match these filters. Adjust or clear them to see more results." : "No reports generated yet. Create your first export above."}</div>}
                </div>
                <div className="activity-pagination">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadReports(reportPage - 1)} disabled={reportPage <= 1 || featureLoading === "reports-screen"}>Previous</button>
                  <span>Page {reportPage} of {Math.max(reportMeta.totalPages, 1)}</span>
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadReports(reportPage + 1)} disabled={reportPage >= reportMeta.totalPages || featureLoading === "reports-screen"}>Next</button>
                </div>
              </article>
            </>
          ) : null}

          {active === "Payments" ? (
            <>
              <section className="welcome payments-screen">
                <div>
                  <p><span /> PAYMENTS</p>
                  <h2>Payment operations</h2>
                  <h3>Reconcile revenue and handle <em>refunds</em> with confidence.</h3>
                </div>
                <div className="welcome-actions">
                  <button className="secondary-button btn-gradient-outline" onClick={() => { setReportType("revenue"); setDialog("report") }}><Icon name="download" size={16} /> Export revenue</button>
                  <button className="primary-button btn-gradient" onClick={() => void loadPayments(paymentPage)} disabled={featureLoading === "payments-screen"}>Refresh</button>
                </div>
              </section>
              <div className="payments-stats">
                <article className="glass-card payment-stat">
                  <h3>Total volume</h3>
                  <strong>{formatCurrency(paymentSummary.totalAmount)}</strong>
                  <small>{paymentMeta.total} matching payment{paymentMeta.total === 1 ? "" : "s"}</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Completed</h3>
                  <strong>{formatCurrency(paymentSummary.completedAmount)}</strong>
                  <small>{paymentSummary.completedCount} settled payment{paymentSummary.completedCount === 1 ? "" : "s"}</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Refunded</h3>
                  <strong>{formatCurrency(paymentSummary.refundedAmount)}</strong>
                  <small>{paymentSummary.refundedCount} refunded payment{paymentSummary.refundedCount === 1 ? "" : "s"}</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Needs attention</h3>
                  <strong>{paymentSummary.failedCount + paymentSummary.processingCount}</strong>
                  <small>{paymentSummary.failedCount} failed · {paymentSummary.processingCount} processing</small>
                </article>
              </div>
              <article className="glass-card payments-card">
                <div className="card-header">
                  <div><h3>Payment ledger</h3><p>Server-side filtered · 25 records per page</p></div>
                </div>
                <div className="payments-filters">
                  <input value={paymentQuery} onChange={(event) => setPaymentQuery(event.target.value)} placeholder="Search payment, booking, customer, business" aria-label="Search payments" />
                  <select value={paymentStatusFilter} onChange={(event) => setPaymentStatusFilter(event.target.value)} aria-label="Filter by payment status">
                    <option value="">All statuses</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="PROCESSING">Processing</option>
                    <option value="FAILED">Failed</option>
                    <option value="REFUNDED">Refunded</option>
                    <option value="PARTIAL_REFUNDED">Partially refunded</option>
                    <option value="PENDING">Pending</option>
                  </select>
                  <select value={paymentMethodFilter} onChange={(event) => setPaymentMethodFilter(event.target.value)} aria-label="Filter by payment method">
                    <option value="">All methods</option>
                    <option value="CARD">Card</option>
                    <option value="CASH">Cash</option>
                  </select>
                  <button className="secondary-button btn-gradient-outline" onClick={() => { setPaymentPage(1); void loadPayments(1) }}>Apply filters</button>
                </div>
                <div className="admin-table-wrap">
                  <table className="admin-table payments-table">
                    <thead>
                      <tr><th>Payment</th><th>Customer / business</th><th>Method</th><th>Amount</th><th>Status</th><th>Created</th><th /></tr>
                    </thead>
                    <tbody>
                      {payments.length ? payments.map((payment) => (
                        <tr key={payment.id}>
                          <td>
                            <button className="payment-row-button" onClick={() => void openPayment(payment)} disabled={actionLoading === payment.id}>
                              <strong>#{payment.id.slice(0, 8).toUpperCase()}</strong>
                              <small>{payment.transactionId ? payment.transactionId.slice(0, 14) : payment.bookingId.slice(0, 14)}</small>
                            </button>
                          </td>
                          <td>
                            <strong>{[payment.booking.customer?.firstName, payment.booking.customer?.lastName].filter(Boolean).join(" ") || "Customer"}</strong>
                            <small>{payment.booking.business?.name ?? payment.booking.service?.name ?? "Lumina booking"}</small>
                          </td>
                          <td>{payment.method ?? "—"}</td>
                          <td>{formatCurrency(payment.amount)}</td>
                          <td><span className={`status ${statusTone(payment.status)}`}><i />{statusLabel(payment.status)}</span></td>
                          <td>{formatShortDate(payment.createdAt)}</td>
                          <td><button className="row-action" onClick={() => void openPayment(payment)}>View</button></td>
                        </tr>
                      )) : <tr><td className="admin-empty" colSpan={7}>No payments found for these filters.</td></tr>}
                    </tbody>
                  </table>
                </div>
                <div className="activity-pagination">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadPayments(paymentPage - 1)} disabled={paymentPage <= 1 || featureLoading === "payments-screen"}>Previous</button>
                  <span>Page {paymentPage} of {Math.max(paymentMeta.totalPages, 1)}</span>
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadPayments(paymentPage + 1)} disabled={paymentPage >= paymentMeta.totalPages || featureLoading === "payments-screen"}>Next</button>
                </div>
              </article>
            </>
          ) : null}

          {active === "Users" ? (
            <>
              <section className="welcome users-screen">
                <div>
                  <p><span /> USERS</p>
                  <h2>Account directory</h2>
                  <h3>Manage customers, businesses, and <em>administrators</em>.</h3>
                </div>
                <div className="welcome-actions">
                  <button className="primary-button btn-gradient" onClick={() => openCreate("CUSTOMER")}><Icon name="plus" size={17} /> Add user</button>
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadUsers(userPage)} disabled={featureLoading === "users-screen"}>Refresh</button>
                </div>
              </section>
              <div className="payments-stats users-stats">
                <article className="glass-card payment-stat">
                  <h3>Matching accounts</h3>
                  <strong>{formatNumber(userMeta.total)}</strong>
                  <small>{hasUserFilters ? "With your current filters" : "Across the Lumina network"}</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Active on page</h3>
                  <strong>{formatNumber(activeUsersOnPage)}</strong>
                  <small>{users.length - activeUsersOnPage} inactive on this page</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Customers on page</h3>
                  <strong>{formatNumber(customersOnPage)}</strong>
                  <small>{users.length - customersOnPage} business and admin accounts</small>
                </article>
              </div>
              <article className="glass-card payments-card users-card-panel">
                <div className="card-header">
                  <div><h3>Accounts</h3><p>Server-side filtered · {pageSize} records per page</p></div>
                </div>
                <form className="activity-filters" onSubmit={applyUserFilters}>
                  <label className="activity-filter-field">
                    <span>Search</span>
                    <input
                      value={userFilters.q}
                      onChange={(event) => setUserFilters((current) => ({ ...current, q: event.target.value }))}
                      placeholder="Email, name, or business"
                      maxLength={120}
                    />
                  </label>
                  <label className="activity-filter-field">
                    <span>Role</span>
                    <select
                      value={userFilters.role}
                      onChange={(event) => setUserFilters((current) => ({ ...current, role: event.target.value as UserRole | "" }))}
                    >
                      <option value="">All roles</option>
                      <option value="CUSTOMER">Customer</option>
                      <option value="BUSINESS">Business</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </label>
                  <label className="activity-filter-field">
                    <span>Sort by</span>
                    <select
                      value={userFilters.sortBy}
                      onChange={(event) => setUserFilters((current) => ({ ...current, sortBy: event.target.value as UserFilterState["sortBy"] }))}
                    >
                      <option value="createdAt">Created</option>
                      <option value="email">Email</option>
                      <option value="lastLoginAt">Last login</option>
                    </select>
                  </label>
                  <label className="activity-filter-field">
                    <span>Order</span>
                    <select
                      value={userFilters.sortOrder}
                      onChange={(event) => setUserFilters((current) => ({ ...current, sortOrder: event.target.value as "asc" | "desc" }))}
                    >
                      <option value="desc">Descending</option>
                      <option value="asc">Ascending</option>
                    </select>
                  </label>
                  <div className="activity-filter-actions">
                    <button className="primary-button btn-gradient" type="submit" disabled={featureLoading === "users-screen"}>Apply filters</button>
                    <button className="secondary-button btn-gradient-outline" type="button" onClick={clearUserFilters} disabled={!hasUserFilters || featureLoading === "users-screen"}>Clear</button>
                  </div>
                </form>
                {featureLoading === "users-screen" ? <div className="admin-state">Loading users…</div> : null}
                <div className="user-log-list">
                  {users.length ? users.map((user) => {
                    const name = [user.customer?.firstName, user.customer?.lastName].filter(Boolean).join(" ") || user.business?.name || user.email
                    const counts = [
                      user.customer?.vehicleCount ? `${formatNumber(user.customer.vehicleCount)} vehicles` : null,
                      user.customer?.bookingCount ? `${formatNumber(user.customer.bookingCount)} bookings` : null,
                      user.business?.serviceCount ? `${formatNumber(user.business.serviceCount)} services` : null,
                      user.business?.bookingCount ? `${formatNumber(user.business.bookingCount)} bookings` : null,
                    ].filter(Boolean).join(" · ")
                    return (
                      <div className={`user-log-entry ${user.isActive ? "active" : "inactive"}`} key={user.id}>
                        <span className="user-log-marker" aria-hidden="true" />
                        <button className="user-log-main" onClick={() => void openUserDetail(user)} disabled={actionLoading === user.id}>
                          <span className="user-avatar" aria-hidden="true">{initials(name)}</span>
                          <span className="user-log-content">
                            <span className="user-log-title">
                              <strong>{name}</strong>
                              <span className="status info"><i />{userRoleLabel(user.role)}</span>
                              <span className={`status ${user.isActive ? "success" : "failed"}`}><i />{user.isActive ? "Active" : "Inactive"}</span>
                              <span className={`status ${user.emailVerified ? "success" : "warning"}`}><i />{user.emailVerified ? "Verified" : "Unverified"}</span>
                            </span>
                            <span className="user-log-subtitle">{user.email}</span>
                            <span className="user-log-meta">
                              <span>Joined {formatShortDate(user.createdAt)}</span>
                              <span>{counts || "No linked activity"}</span>
                            </span>
                          </span>
                          <span className="user-log-time">Last seen {timeAgo(user.lastLoginAt)}</span>
                          <Icon name="chevron" size={16} />
                        </button>
                        <span className="user-log-actions">
                          <button className="row-action" onClick={() => openUserEdit(user)} disabled={actionLoading === user.id}>Edit</button>
                          {user.isActive ? (
                            <button
                              className="reject deactivate-user-button"
                              onClick={() => requestUserDeactivation(user)}
                              disabled={actionLoading === user.id}
                              aria-disabled={isOwnAccount(user, profile)}
                              title={isOwnAccount(user, profile) ? "You can't deactivate your own account" : undefined}
                            >
                              {isOwnAccount(user, profile) ? "Your account" : "Deactivate"}
                            </button>
                          ) : (
                            <button className="approve" onClick={() => void activateUser(user)} disabled={actionLoading === user.id}>Activate</button>
                          )}
                        </span>
                      </div>
                    )
                  }) : <div className="admin-empty">{hasUserFilters ? "No accounts match these filters. Adjust or clear them to see more results." : "No accounts found."}</div>}
                </div>
                <div className="activity-pagination">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadUsers(userPage - 1)} disabled={userPage <= 1 || featureLoading === "users-screen"}>Previous</button>
                  <span>Page {userPage} of {Math.max(userMeta.totalPages, 1)}</span>
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadUsers(userPage + 1)} disabled={userPage >= userMeta.totalPages || featureLoading === "users-screen"}>Next</button>
                </div>
                </article>
            </>
          ) : null}

          {active === "Customers" ? (
            <>
              <section className="welcome customers-screen">
                <div>
                  <p><span /> CUSTOMERS</p>
                  <h2>Customer directory</h2>
                  <h3>View profiles, bookings, vehicles, and <em>account status</em>.</h3>
                </div>
                <div className="welcome-actions">
                  <button className="primary-button btn-gradient" onClick={() => openCreate("CUSTOMER", true)}><Icon name="plus" size={17} /> Add customer</button>
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadCustomers(customerPage)} disabled={featureLoading === "customers-screen"}>Refresh</button>
                </div>
              </section>
              <div className="payments-stats customers-stats">
                <article className="glass-card payment-stat">
                  <h3>Total customers</h3>
                  <strong>{formatNumber(customerMeta.total)}</strong>
                  <small>{hasCustomerFilters ? "Matching your current search" : "Across the Lumina network"}</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Active on page</h3>
                  <strong>{formatNumber(activeCustomersOnPage)}</strong>
                  <small>{customers.length - activeCustomersOnPage} inactive on this page</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Verified email</h3>
                  <strong>{formatNumber(verifiedCustomersOnPage)}</strong>
                  <small>{customers.length - verifiedCustomersOnPage} unverified on this page</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>With bookings</h3>
                  <strong>{formatNumber(customersWithBookingsOnPage)}</strong>
                  <small>Customers with booking history here</small>
                </article>
              </div>
              <article className="glass-card payments-card customers-card-panel">
                <div className="card-header">
                  <div><h3>Customers</h3><p>Server-side filtered · {pageSize} records per page</p></div>
                </div>
                <form className="activity-filters" onSubmit={applyCustomerFilters}>
                  <label className="activity-filter-field">
                    <span>Search</span>
                    <input
                      value={customerFilters.q}
                      onChange={(event) => setCustomerFilters((current) => ({ ...current, q: event.target.value }))}
                      placeholder="Email or customer name"
                      maxLength={120}
                    />
                  </label>
                  <label className="activity-filter-field">
                    <span>Sort by</span>
                    <select
                      value={customerFilters.sortBy}
                      onChange={(event) => setCustomerFilters((current) => ({ ...current, sortBy: event.target.value as CustomerFilterState["sortBy"] }))}
                    >
                      <option value="createdAt">Created</option>
                      <option value="email">Email</option>
                      <option value="lastLoginAt">Last login</option>
                    </select>
                  </label>
                  <label className="activity-filter-field">
                    <span>Order</span>
                    <select
                      value={customerFilters.sortOrder}
                      onChange={(event) => setCustomerFilters((current) => ({ ...current, sortOrder: event.target.value as "asc" | "desc" }))}
                    >
                      <option value="desc">Descending</option>
                      <option value="asc">Ascending</option>
                    </select>
                  </label>
                  <div className="activity-filter-actions">
                    <button className="primary-button btn-gradient" type="submit" disabled={featureLoading === "customers-screen"}>Apply filters</button>
                    <button className="secondary-button btn-gradient-outline" type="button" onClick={clearCustomerFilters} disabled={!hasCustomerFilters || featureLoading === "customers-screen"}>Clear</button>
                  </div>
                </form>
                {featureLoading === "customers-screen" ? <div className="admin-state">Loading customers…</div> : null}
                <div className="user-log-list">
                  {customers.length ? customers.map((customer) => {
                    const name = accountName(customer)
                    const meta = [
                      customer.customer?.phone ? `Phone ${customer.customer.phone}` : null,
                      customer.customer?.vehicleCount ? `${formatNumber(customer.customer.vehicleCount)} vehicles` : null,
                      customer.customer?.bookingCount ? `${formatNumber(customer.customer.bookingCount)} bookings` : null,
                    ].filter(Boolean).join(" · ")
                    return (
                      <div className={`user-log-entry ${customer.isActive ? "active" : "inactive"}`} key={customer.id}>
                        <span className="user-log-marker" aria-hidden="true" />
                        <button className="user-log-main" onClick={() => void openUserDetail(customer)} disabled={actionLoading === customer.id}>
                          <span className="user-avatar" aria-hidden="true">{initials(name)}</span>
                          <span className="user-log-content">
                            <span className="user-log-title">
                              <strong>{name}</strong>
                              <span className={`status ${customer.isActive ? "success" : "failed"}`}><i />{customer.isActive ? "Active" : "Inactive"}</span>
                              <span className={`status ${customer.emailVerified ? "success" : "warning"}`}><i />{customer.emailVerified ? "Verified" : "Unverified"}</span>
                            </span>
                            <span className="user-log-subtitle">{customer.email}</span>
                            <span className="user-log-meta">
                              <span>Joined {formatShortDate(customer.createdAt)}</span>
                              <span>{meta || "No linked activity"}</span>
                            </span>
                          </span>
                          <span className="user-log-time">Last seen {timeAgo(customer.lastLoginAt)}</span>
                          <Icon name="chevron" size={16} />
                        </button>
                        <span className="user-log-actions">
                          <button className="row-action" onClick={() => openUserEdit(customer)} disabled={actionLoading === customer.id}>Edit</button>
                          {customer.isActive ? (
                            <button
                              className="reject deactivate-user-button"
                              onClick={() => requestUserDeactivation(customer)}
                              disabled={actionLoading === customer.id}
                              aria-disabled={isOwnAccount(customer, profile)}
                              title={isOwnAccount(customer, profile) ? "You can't deactivate your own account" : undefined}
                            >
                              {isOwnAccount(customer, profile) ? "Your account" : "Deactivate"}
                            </button>
                          ) : (
                            <button className="approve" onClick={() => void activateUser(customer)} disabled={actionLoading === customer.id}>Activate</button>
                          )}
                        </span>
                      </div>
                    )
                  }) : <div className="admin-empty">{hasCustomerFilters ? "No customers match this search. Adjust or clear the filter to see more results." : "No customers yet. Add a customer to start the directory."}</div>}
                </div>
                <div className="activity-pagination">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadCustomers(customerPage - 1)} disabled={customerPage <= 1 || featureLoading === "customers-screen"}>Previous</button>
                  <span>Page {customerPage} of {Math.max(customerMeta.totalPages, 1)}</span>
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadCustomers(customerPage + 1)} disabled={customerPage >= customerMeta.totalPages || featureLoading === "customers-screen"}>Next</button>
                </div>
              </article>
            </>
          ) : null}

          {active === "Profile" ? (
            <>
              <section className="welcome profile-screen">
                <div>
                  <p><span /> PROFILE</p>
                  <h2>Administrator profile</h2>
                  <h3>Keep your identity, photo, and console preferences <em>up to date</em>.</h3>
                </div>
                <div className="welcome-actions">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadUserSettings(true)} disabled={settingsLoading}>{settingsLoading ? "Refreshing…" : "Refresh details"}</button>
                  <button className="primary-button btn-gradient" onClick={() => setDialog("logout")}><Icon name="logout" size={16} /> Sign out</button>
                </div>
              </section>

              <div className="profile-layout">
                <article className="glass-card profile-settings-card">
                  <div className="settings-card-banner">
                    <span className="settings-banner-glow" aria-hidden="true" />
                    <div className="settings-identity-strip">
                      <div className="avatar avatar-admin"><Image src={avatarSrc} alt={displayName} width={64} height={64} unoptimized /><span /></div>
                      <div className="settings-identity-copy">
                        <h4>{profile?.name || displayName}</h4>
                        <p>{profile?.email || "Administrator"}</p>
                      </div>
                      <span className="status success"><i />Administrator</span>
                    </div>
                    <span className="settings-banner-glyph" aria-hidden="true"><Icon name="settings" size={28} /></span>
                  </div>
                  <div className="settings-card-intro">
                    <div>
                      <span className="settings-eyebrow"><Icon name="sparkle" size={13} /> ACCOUNT CONTROL</span>
                      <h3>Administrator settings</h3>
                      <p>Manage your account and personal console preferences.</p>
                    </div>
                    <div className="profile-tabs" role="tablist" aria-label="Administrator settings">
                      <button className={profileTab === "profile" ? "active" : ""} type="button" role="tab" aria-selected={profileTab === "profile"} onClick={() => setProfileTab("profile")}>My profile</button>
                      <button className={profileTab === "settings" ? "active" : ""} type="button" role="tab" aria-selected={profileTab === "settings"} onClick={() => setProfileTab("settings")}>Settings</button>
                    </div>
                  </div>

                  {profileTab === "profile" ? (
                    <div className="profile-tab-panel" role="tabpanel">
                      <form id="profile-form" className="admin-form profile-form" onSubmit={(event) => void submitSettings(event)}>
                        <div className="admin-field">
                          <label htmlFor="profile-display-name">Display name</label>
                          <input id="profile-display-name" value={profileForm.name} onChange={(event) => setProfileForm((current) => ({ ...current, name: event.target.value }))} placeholder="Your name" maxLength={100} />
                        </div>
                        <div className="admin-field-grid">
                          <div className="admin-field">
                            <label htmlFor="profile-current-password">Current password</label>
                            <input id="profile-current-password" name="current-password" type="password" autoComplete="current-password" value={profileForm.currentPassword} onChange={(event) => setProfileForm((current) => ({ ...current, currentPassword: event.target.value }))} placeholder="Only for password changes" />
                          </div>
                          <div className="admin-field">
                            <label htmlFor="profile-new-password">New password</label>
                            <input id="profile-new-password" name="new-password" type="password" autoComplete="new-password" value={profileForm.newPassword} onChange={(event) => setProfileForm((current) => ({ ...current, newPassword: event.target.value }))} placeholder="At least 8 characters" minLength={8} />
                          </div>
                        </div>
                      </form>
                      <div className="admin-divider" />
                      <div className="admin-avatar-row profile-avatar-upload">
                        <button className="avatar-upload-placeholder" type="button" onClick={() => avatarInputRef.current?.click()} disabled={actionLoading === "avatar"} aria-label="Choose profile photo">
                          <Image src={avatarSrc} alt="" width={72} height={72} unoptimized />
                          <span>{actionLoading === "avatar" ? "Uploading…" : "Choose image"}</span>
                        </button>
                        <input
                          ref={avatarInputRef}
                          className="avatar-input"
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={(event) => {
                            const file = event.target.files?.[0] ?? null
                            setAvatarFile(file)
                            void handleAvatarFile(file)
                            event.target.value = ""
                          }}
                        />
                        <div className="avatar-upload-copy">
                          <strong>{avatarFile?.name ?? "Upload a profile photo"}</strong>
                          <p>JPG, PNG, WEBP, or GIF up to 5 MB. Your photo is saved to Cloudinary.</p>
                        </div>
                      </div>
                      <div className="admin-dialog-actions profile-settings-actions">
                        <button className="primary-button btn-gradient profile-save-button" type="submit" form="profile-form" disabled={actionLoading === "settings"}>
                          {actionLoading === "settings" ? "Saving…" : "Save profile"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="profile-tab-panel settings-panel" role="tabpanel">
                      <form id="user-settings-form" className="admin-form settings-form" onSubmit={(event) => { event.preventDefault(); void saveUserSettings() }}>
                        <section className="settings-section">
                          <h4><span className="settings-section-icon"><Icon name="grid" size={14} /></span>Appearance &amp; dashboard</h4>
                          <div className="admin-field-grid">
                            <SettingSelect id="settings-theme" label="Theme" hint="Choose how Lumina looks on this device." value={userSettings.appearance.theme} options={["system", "light", "dark"]} onChange={(value) => {
                              const theme = value as AdminUserSettings["appearance"]["theme"]
                              setUserSettings((current) => ({ ...current, appearance: { ...current.appearance, theme } }))
                              setTheme(theme)
                            }} />
                            <SettingSelect id="settings-density" label="Density" hint="Adjust spacing across the console." value={userSettings.appearance.density} options={["comfortable", "compact"]} onChange={(value) => setUserSettings((current) => ({ ...current, appearance: { ...current.appearance, density: value as AdminUserSettings["appearance"]["density"] } }))} />
                            <SettingSelect id="settings-range" label="Default range" hint="Set the starting window for charts and reports." value={userSettings.dashboard.defaultRange} options={["7 days", "30 days", "90 days"]} onChange={(value) => setUserSettings((current) => ({ ...current, dashboard: { ...current.dashboard, defaultRange: value as AdminUserSettings["dashboard"]["defaultRange"] } }))} />
                            <SettingSelect id="settings-page-size" label="Page size" hint="Rows shown on each directory page." value={String(userSettings.dashboard.pageSize)} options={["10", "20", "25", "50", "100"]} onChange={(value) => setUserSettings((current) => ({ ...current, dashboard: { ...current.dashboard, pageSize: Number(value) } }))} />
                          </div>
                        </section>

                        <section className="settings-section">
                          <h4><span className="settings-section-icon violet"><Icon name="droplet" size={14} /></span>Localization</h4>
                          <div className="admin-field-grid">
                            <div className="admin-field">
                              <label htmlFor="settings-timezone"><strong>Timezone</strong><small>Used for dates and scheduled activity.</small></label>
                              <input id="settings-timezone" value={userSettings.localization.timezone} onChange={(event) => setUserSettings((current) => ({ ...current, localization: { ...current.localization, timezone: event.target.value } }))} placeholder="Africa/Accra" maxLength={64} />
                            </div>
                            <SettingSelect id="settings-date-format" label="Date format" hint="Pick your preferred date display." value={userSettings.localization.dateFormat} options={["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]} onChange={(value) => setUserSettings((current) => ({ ...current, localization: { ...current.localization, dateFormat: value as AdminUserSettings["localization"]["dateFormat"] } }))} />
                            <SettingSelect id="settings-currency" label="Currency" hint="Applied across monetary values." value={userSettings.localization.currency} options={["GHC", "USD"]} onChange={(value) => setUserSettings((current) => ({ ...current, localization: { ...current.localization, currency: value as AdminUserSettings["localization"]["currency"] } }))} />
                          </div>
                        </section>

                        <section className="settings-section">
                          <h4><span className="settings-section-icon blue"><Icon name="bell" size={14} /></span>Notification preferences</h4>
                          <div className="settings-toggle-grid">
                            <SettingToggle label="Email notifications" description="Send important updates to your inbox." checked={userSettings.notifications.email} onChange={(checked) => setUserSettings((current) => ({ ...current, notifications: { ...current.notifications, email: checked } }))} />
                            <SettingToggle label="SMS notifications" description="Send urgent alerts to your phone." checked={userSettings.notifications.sms} onChange={(checked) => setUserSettings((current) => ({ ...current, notifications: { ...current.notifications, sms: checked } }))} />
                            <SettingToggle label="In-app notifications" description="Show alerts inside the admin console." checked={userSettings.notifications.inApp} onChange={(checked) => setUserSettings((current) => ({ ...current, notifications: { ...current.notifications, inApp: checked } }))} />
                          </div>
                        </section>

                        <section className="settings-section">
                          <h4><span className="settings-section-icon green"><Icon name="shield" size={14} /></span>Profile visibility</h4>
                          <div className="settings-toggle-grid">
                            <SettingToggle label="Visible to customers" description="Allow customers to see your administrator profile." checked={userSettings.privacy.showProfileToCustomers} onChange={(checked) => setUserSettings((current) => ({ ...current, privacy: { ...current.privacy, showProfileToCustomers: checked } }))} />
                            <SettingToggle label="Visible to businesses" description="Allow business partners to see your administrator profile." checked={userSettings.privacy.showProfileToBusinesses} onChange={(checked) => setUserSettings((current) => ({ ...current, privacy: { ...current.privacy, showProfileToBusinesses: checked } }))} />
                          </div>
                        </section>
                      </form>
                      <div className="admin-dialog-actions profile-settings-actions">
                        <button className="primary-button btn-gradient profile-save-button" type="submit" form="user-settings-form" disabled={settingsLoading}>
                          {settingsLoading ? "Saving…" : "Save settings"}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              </div>
            </>
          ) : null}

          {active === "Help" ? (
            <>
              <section className="welcome help-screen">
                <div>
                  <p><span /> HELP CENTER</p>
                  <h2>Admin console guide</h2>
                  <h3>Find the right tools faster and keep the <em>Lumina</em> network moving.</h3>
                </div>
                <div className="welcome-actions">
                  <button className="secondary-button btn-gradient-outline" onClick={() => handleNav("Activity")}><Icon name="chart" size={16} /> View activity</button>
                  <button className="primary-button btn-gradient" onClick={() => openProfile()}><Icon name="settings" size={16} /> Profile settings</button>
                </div>
              </section>

              <div className="help-grid">
                <article className="glass-card help-card">
                  <span className="help-mark violet"><Icon name="grid" size={20} /></span>
                  <h3>Start here</h3>
                  <p>Review live metrics, clear the verification queue, and keep an eye on bookings.</p>
                  <button onClick={() => handleNav("Overview")}>Open overview <Icon name="arrow" size={14} /></button>
                </article>
                <article className="glass-card help-card">
                  <span className="help-mark cyan"><Icon name="users" size={20} /></span>
                  <h3>People &amp; partners</h3>
                  <p>Manage customers, businesses, account states, and verification decisions.</p>
                  <button onClick={() => handleNav("Users")}>Open users <Icon name="arrow" size={14} /></button>
                </article>
                <article className="glass-card help-card">
                  <span className="help-mark blue"><Icon name="calendar" size={20} /></span>
                  <h3>Daily operations</h3>
                  <p>Filter bookings, review payments, issue refunds, and cancel appointments.</p>
                  <button onClick={() => handleNav("Bookings")}>Open bookings <Icon name="arrow" size={14} /></button>
                </article>
              </div>

              <article className="glass-card help-guide-card">
                <div className="card-header">
                  <div><h3>Quick reference</h3><p>What each workspace is for</p></div>
                </div>
                <div className="help-feature-grid">
                  {Object.keys(HELP_FEATURES).map((key) => (
                    <button className="help-feature-card" type="button" key={key} onClick={() => openHelpFeature(key)}>
                      <span>{key}</span>
                      <strong>{HELP_FEATURES[key].summary}</strong>
                      <Icon name="chevron" size={14} />
                    </button>
                  ))}
                </div>
              </article>
            </>
          ) : null}

          {active === "Bookings" ? (
            <>
              <section className="welcome bookings-screen">
                <div>
                  <p><span /> BOOKINGS</p>
                  <h2>Booking ledger</h2>
                  <h3>Track every appointment, payment state, and <em>service journey</em>.</h3>
                </div>
                <div className="welcome-actions">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadBookings(bookingPage)} disabled={featureLoading === "bookings-screen"}>Refresh</button>
                </div>
              </section>
              <div className="payments-stats bookings-stats">
                <article className="glass-card payment-stat">
                  <h3>Matching bookings</h3>
                  <strong>{formatNumber(bookingMeta.total)}</strong>
                  <small>{hasBookingFilters ? "With your current filters" : "Across the Lumina network"}</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Active on page</h3>
                  <strong>{formatNumber(activeBookingsOnPage)}</strong>
                  <small>Pending, confirmed, or in progress</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Completed on page</h3>
                  <strong>{formatNumber(completedBookingsOnPage)}</strong>
                  <small>{bookingDirectory.length - completedBookingsOnPage} with other statuses</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Value on page</h3>
                  <strong>{formatCurrency(bookingValueOnPage, true)}</strong>
                  <small>Booking value in current results</small>
                </article>
              </div>
              <article className="glass-card payments-card bookings-card-panel">
                <div className="card-header">
                  <div><h3>Bookings</h3><p>Server-side filtered · {pageSize} records per page</p></div>
                </div>
                <form className="activity-filters" onSubmit={applyBookingFilters}>
                  <label className="activity-filter-field">
                    <span>Exact date</span>
                    <input type="date" value={bookingFilters.date} onChange={(event) => setBookingFilters((current) => ({ ...current, date: event.target.value }))} />
                  </label>
                  <label className="activity-filter-field">
                    <span>Status</span>
                    <select
                      value={bookingFilters.status}
                      onChange={(event) => setBookingFilters((current) => ({ ...current, status: event.target.value as BookingFilterState["status"] }))}
                    >
                      <option value="">All statuses</option>
                      <option value="PENDING">Pending</option>
                      <option value="CONFIRMED">Confirmed</option>
                      <option value="IN_PROGRESS">In progress</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="CANCELLED">Cancelled</option>
                      <option value="NO_SHOW">No show</option>
                    </select>
                  </label>
                  <label className="activity-filter-field">
                    <span>From</span>
                    <input type="date" value={bookingFilters.from} onChange={(event) => setBookingFilters((current) => ({ ...current, from: event.target.value }))} />
                  </label>
                  <label className="activity-filter-field">
                    <span>To</span>
                    <input type="date" value={bookingFilters.to} onChange={(event) => setBookingFilters((current) => ({ ...current, to: event.target.value }))} />
                  </label>
                  <div className="activity-filter-actions">
                    <button className="primary-button btn-gradient" type="submit" disabled={featureLoading === "bookings-screen"}>Apply filters</button>
                    <button className="secondary-button btn-gradient-outline" type="button" onClick={clearBookingFilters} disabled={!hasBookingFilters || featureLoading === "bookings-screen"}>Clear</button>
                  </div>
                </form>
                {featureLoading === "bookings-screen" ? <div className="admin-state">Loading bookings…</div> : null}
                <div className="user-log-list">
                  {bookingDirectory.length ? bookingDirectory.map((booking) => {
                    const customer = [booking.customer?.firstName, booking.customer?.lastName].filter(Boolean).join(" ") || "Customer"
                    const details = [booking.business?.name, booking.service?.name].filter(Boolean).join(" · ") || "Service details pending"
                    const canCancel = !["CANCELLED", "COMPLETED", "NO_SHOW"].includes(booking.status)
                    return (
                      <div className={`user-log-entry ${statusTone(booking.status)}`} key={booking.id}>
                        <span className="user-log-marker" aria-hidden="true" />
                        <button className="user-log-main" onClick={() => void openBookingDetail(booking)} disabled={actionLoading === booking.id}>
                          <span className="user-avatar" aria-hidden="true"><Icon name="calendar" size={18} /></span>
                          <span className="user-log-content">
                            <span className="user-log-title">
                              <strong>#{booking.id.slice(0, 8).toUpperCase()}</strong>
                              <span className={`status ${statusTone(booking.status)}`}><i />{statusLabel(booking.status)}</span>
                              <span className={`status ${booking.payment?.status ? statusTone(booking.payment.status) : "warning"}`}><i />{booking.payment?.status ? `Payment ${statusLabel(booking.payment.status)}` : "Payment pending"}</span>
                            </span>
                            <span className="user-log-subtitle">{customer} · {details}</span>
                            <span className="user-log-meta">
                              <span>{formatShortDate(booking.date)} · {booking.timeSlot}</span>
                              <span>{formatCurrency(booking.totalPrice)}</span>
                              <span>Created {timeAgo(booking.createdAt)}</span>
                            </span>
                          </span>
                          <span className="user-log-time">{booking.vehicle?.licensePlate ?? "No plate"}</span>
                          <Icon name="chevron" size={16} />
                        </button>
                        <span className="user-log-actions">
                          {canCancel ? (
                            <button className="reject deactivate-user-button" onClick={() => void cancelBooking(booking)} disabled={actionLoading === booking.id} aria-label={`Cancel booking ${booking.id}`}>Cancel</button>
                          ) : null}
                        </span>
                      </div>
                    )
                  }) : <div className="admin-empty">{hasBookingFilters ? "No bookings match these filters. Adjust or clear them to see more results." : "No bookings yet. New appointments will appear here."}</div>}
                </div>
                <div className="activity-pagination">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadBookings(bookingPage - 1)} disabled={bookingPage <= 1 || featureLoading === "bookings-screen"}>Previous</button>
                  <span>Page {bookingPage} of {Math.max(bookingMeta.totalPages, 1)}</span>
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadBookings(bookingPage + 1)} disabled={bookingPage >= bookingMeta.totalPages || featureLoading === "bookings-screen"}>Next</button>
                </div>
              </article>
            </>
          ) : null}

          {active === "Businesses" ? (
            <>
              <section className="welcome businesses-screen">
                <div>
                  <p><span /> BUSINESSES</p>
                  <h2>Business directory</h2>
                  <h3>Review applications, monitor activity, and manage <em>verified partners</em>.</h3>
                </div>
                <div className="welcome-actions">
                  <button className="primary-button btn-gradient" onClick={() => openCreate("BUSINESS")}><Icon name="plus" size={17} /> Add business</button>
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadBusinesses(businessPage)} disabled={featureLoading === "businesses-screen"}>Refresh</button>
                </div>
              </section>
              <div className="payments-stats businesses-stats">
                <article className="glass-card payment-stat">
                  <h3>Matching businesses</h3>
                  <strong>{formatNumber(businessMeta.total)}</strong>
                  <small>{hasBusinessFilters ? "With your current filters" : "Across the Lumina network"}</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Pending on page</h3>
                  <strong>{formatNumber(pendingBusinessesOnPage)}</strong>
                  <small>{businesses.length - pendingBusinessesOnPage} already reviewed here</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Active on page</h3>
                  <strong>{formatNumber(activeBusinessesOnPage)}</strong>
                  <small>{businesses.length - activeBusinessesOnPage} inactive on this page</small>
                </article>
                <article className="glass-card payment-stat">
                  <h3>Services on page</h3>
                  <strong>{formatNumber(businessServicesOnPage)}</strong>
                  <small>Listed across current results</small>
                </article>
              </div>
              <article className="glass-card payments-card businesses-card-panel">
                <div className="card-header">
                  <div><h3>Businesses</h3><p>Server-side filtered · {pageSize} records per page</p></div>
                </div>
                <form className="activity-filters" onSubmit={applyBusinessFilters}>
                  <label className="activity-filter-field">
                    <span>Search</span>
                    <input
                      value={businessFilters.q}
                      onChange={(event) => setBusinessFilters((current) => ({ ...current, q: event.target.value }))}
                      placeholder="Business, city, or owner email"
                      maxLength={120}
                    />
                  </label>
                  <label className="activity-filter-field">
                    <span>Verification</span>
                    <select
                      value={businessFilters.status}
                      onChange={(event) => setBusinessFilters((current) => ({ ...current, status: event.target.value as BusinessFilterState["status"] }))}
                    >
                      <option value="">All statuses</option>
                      <option value="PENDING">Pending</option>
                      <option value="APPROVED">Approved</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                  </label>
                  <label className="activity-filter-field">
                    <span>Account</span>
                    <select
                      value={businessFilters.isActive}
                      onChange={(event) => setBusinessFilters((current) => ({ ...current, isActive: event.target.value as BusinessFilterState["isActive"] }))}
                    >
                      <option value="">All accounts</option>
                      <option value="true">Active</option>
                      <option value="false">Inactive</option>
                    </select>
                  </label>
                  <div className="activity-filter-actions">
                    <button className="primary-button btn-gradient" type="submit" disabled={featureLoading === "businesses-screen"}>Apply filters</button>
                    <button className="secondary-button btn-gradient-outline" type="button" onClick={clearBusinessFilters} disabled={!hasBusinessFilters || featureLoading === "businesses-screen"}>Clear</button>
                  </div>
                </form>
                {featureLoading === "businesses-screen" ? <div className="admin-state">Loading businesses…</div> : null}
                <div className="user-log-list">
                  {businesses.length ? businesses.map((business) => {
                    const location = [business.city, business.state].filter(Boolean).join(", ")
                    const counts = [
                      business._count?.services ? `${formatNumber(business._count.services)} services` : null,
                      business._count?.bookings ? `${formatNumber(business._count.bookings)} bookings` : null,
                    ].filter(Boolean).join(" · ")
                    return (
                      <div className={`user-log-entry ${business.verificationStatus.toLowerCase()}`} key={business.id}>
                        <span className="user-log-marker" aria-hidden="true" />
                        <button className="user-log-main" onClick={() => void openBusinessDetail(business)} disabled={actionLoading === business.id}>
                          <span className="user-avatar" aria-hidden="true">{initials(business.name)}</span>
                          <span className="user-log-content">
                            <span className="user-log-title">
                              <strong>{business.name}</strong>
                              <span className={`status ${statusTone(business.verificationStatus)}`}><i />{statusLabel(business.verificationStatus)}</span>
                              <span className={`status ${business.isActive ? "success" : "failed"}`}><i />{business.isActive ? "Active" : "Inactive"}</span>
                            </span>
                            <span className="user-log-subtitle">{business.owner?.email ?? "No owner email"}</span>
                            <span className="user-log-meta">
                              <span>{location || "Location pending"}</span>
                              <span>{counts || "No linked services yet"}</span>
                            </span>
                          </span>
                          <span className="user-log-time">Added {timeAgo(business.createdAt)}</span>
                          <Icon name="chevron" size={16} />
                        </button>
                        <span className="user-log-actions">
                          {business.verificationStatus === "PENDING" ? (
                            <>
                              <button className="reject" onClick={() => void reviewBusiness(business, "REJECT")} disabled={actionLoading === business.id} aria-label={`Reject ${business.name}`}>Reject</button>
                              <button className="approve" onClick={() => void reviewBusiness(business, "APPROVE")} disabled={actionLoading === business.id} aria-label={`Approve ${business.name}`}>Approve</button>
                            </>
                          ) : null}
                          {business.isActive ? (
                            <button className="reject deactivate-user-button" onClick={() => void deactivateBusiness(business)} disabled={actionLoading === business.id} aria-label={`Deactivate ${business.name}`}>Deactivate</button>
                          ) : null}
                        </span>
                      </div>
                    )
                  }) : <div className="admin-empty">{hasBusinessFilters ? "No businesses match these filters. Adjust or clear them to see more results." : "No businesses yet. Add a business to start the directory."}</div>}
                </div>
                <div className="activity-pagination">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadBusinesses(businessPage - 1)} disabled={businessPage <= 1 || featureLoading === "businesses-screen"}>Previous</button>
                  <span>Page {businessPage} of {Math.max(businessMeta.totalPages, 1)}</span>
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadBusinesses(businessPage + 1)} disabled={businessPage >= businessMeta.totalPages || featureLoading === "businesses-screen"}>Next</button>
                </div>
              </article>
            </>
          ) : null}

          {active === "Notifications" || active === "Activity" || active === "Audit log" || active === "Reviews" || active === "Reports" || active === "Payments" || active === "Users" || active === "Customers" || active === "Bookings" || active === "Businesses" || active === "Profile" || active === "Help" ? null : (

          <>
          <section className="welcome">
            <div>
              <p><span /> {refreshing ? "REFRESHING" : "LIVE OVERVIEW"}</p>
              <h2>{greeting}, {displayName}.</h2>
              <h3>Your network is looking <em>exceptional</em> today.</h3>
            </div>
            <div className="welcome-actions">
              <button className="secondary-button btn-gradient-outline" onClick={() => { setReportJob(null); setDialog("report") }}><Icon name="download" size={16} /> Export report</button>
              <button className="primary-button btn-gradient" onClick={() => openCreate("BUSINESS")}><Icon name="plus" size={17} /> Add business</button>
            </div>
          </section>

          <section className="kpi-grid">
            <article className="kpi-card users-card">
              <div className="card-aurora" aria-hidden="true" />
              <div className="kpi-head"><h3>Total users</h3><OrbIcon icon="users" tone="violet" /></div>
              <strong className="kpi-number">{formatNumber(metrics?.totalUsers)}</strong>
              <div className="kpi-foot"><span className="up">Live</span><span>All accounts</span></div>
              <div className="mini-graph violet" aria-hidden="true">{chartValues.slice(-10).map((value, index) => <i key={index} style={{ height: `${Math.max(12, (value / chartMax) * 100)}%` }} />)}</div>
            </article>
            <article className="kpi-card business-card">
              <div className="card-aurora" aria-hidden="true" />
              <div className="kpi-head"><h3>Active businesses</h3><OrbIcon icon="building" tone="blue" /></div>
              <strong className="kpi-number">{formatNumber(liveBusinessCount)}</strong>
              <div className="kpi-foot"><span className="up">Live</span><span>{pendingCount} awaiting review</span></div>
              <div className="orbit-stat" aria-hidden="true"><div className="orbit-ring"><i /><i /><i /></div><b>{pendingCount}</b></div>
            </article>
            <article className="kpi-card bookings-card">
              <div className="card-aurora" aria-hidden="true" />
              <div className="kpi-head"><h3>Bookings · {range}</h3><OrbIcon icon="calendar" tone="cyan" /></div>
              <strong className="kpi-number">{formatNumber(bookings.length)}</strong>
              <div className="kpi-foot"><span className="up">{formatNumber(metrics?.bookingsToday)} today</span><span>In range</span></div>
              <div className="spark-line" aria-hidden="true">
                <svg viewBox="0 0 760 230" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="miniFill" x1="0" y1="0" x2="0" y2="1">
                      <stop stopColor="#24e1ff" stopOpacity=".35" />
                      <stop offset="1" stopColor="#24e1ff" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d={chartArea} fill="url(#miniFill)" />
                  <path d={chartLine} fill="none" stroke="#24e1ff" strokeWidth="2.5" />
                </svg>
              </div>
            </article>
            <article className="kpi-card revenue-card">
              <div className="revenue-beam" aria-hidden="true" />
              <div className="kpi-head"><h3>Revenue · MTD</h3><OrbIcon icon="card" tone="royal" /></div>
              <strong className="kpi-number">{formatCurrency(metrics?.revenueMTD, true)}</strong>
              <div className="kpi-foot"><span className="up">{formatCurrency(windowRevenue, true)}</span><span>In range</span></div>
              <div className="revenue-meter" aria-hidden="true"><i style={{ width: `${revenueShare}%` }} /></div>
            </article>
          </section>

          <section className="charts-grid">
            <article className="glass-card revenue-chart-card">
              <div className="card-header">
                <div><h3>Booking revenue</h3><p>Booking value across the Lumina network</p></div>
                <div className="range-tabs">
                  {["7 days", "30 days", "90 days"].map((item) => (
                    <button key={item} className={range === item ? "selected" : ""} onClick={() => setRange(item)}>{item}</button>
                  ))}
                </div>
              </div>
              <div className="chart-summary"><strong>{formatCurrency(windowRevenue)}</strong><span>Live</span><small>Booking value in range</small></div>
              <div className="hero-chart">
                <div className="axis-labels"><span>{formatCurrency(chartMax, true)}</span><span>{formatCurrency(chartMax * .75, true)}</span><span>{formatCurrency(chartMax * .5, true)}</span><span>{formatCurrency(chartMax * .25, true)}</span><span>{formatCurrency(0, true)}</span></div>
                <div className="grid-lines"><i /><i /><i /><i /><i /></div>
                <svg viewBox="0 0 760 230" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                      <stop stopColor="#5b5cff" stopOpacity=".48" />
                      <stop offset=".48" stopColor="#178cff" stopOpacity=".16" />
                      <stop offset="1" stopColor="#0a101f" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="line" x1="0" x2="1">
                      <stop stopColor="#7b5cff" />
                      <stop offset=".5" stopColor="#249dff" />
                      <stop offset="1" stopColor="#33edff" />
                    </linearGradient>
                    <filter id="glow">
                      <feGaussianBlur stdDeviation="5" result="blur" />
                      <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                    </filter>
                  </defs>
                  <path className="area-shadow" d={chartArea} />
                  <path d={chartArea} fill="url(#area)" />
                  <path d={chartLine} fill="none" stroke="url(#line)" strokeWidth="4" strokeLinecap="round" filter="url(#glow)" />
                </svg>
                <div className="chart-tooltip"><span>{chartLabels.at(-1) ?? "No data"}</span><strong>{formatCurrency(chartValues.at(-1))}</strong><small>{formatNumber(bookings.length)} bookings</small></div>
                <div className="x-labels">{chartLabels.length ? chartLabels.map((label) => <span key={label}>{label}</span>) : <span>No booking data</span>}</div>
              </div>
            </article>

            <article className="glass-card donut-card">
              <div className="card-header">
                <div><h3>Booking status</h3><p>{formatNumber(bookings.length)} total bookings</p></div>
                <button className="more-button" onClick={() => setDialog("insights")} aria-label="Booking insights"><Icon name="more" size={18} /></button>
              </div>
              <div className="donut-stage">
                <div className="donut-shadow" aria-hidden="true" />
                <div className="donut-extrusion" aria-hidden="true" style={{ background: donutBackground }} />
                <div
                  className="donut"
                  role="img"
                  aria-label={`Booking status distribution: ${statusLegend.length ? statusLegend.map((item) => `${item.label} ${item.percent}%`).join(", ") : "No bookings"}`}
                  style={{ background: donutBackground }}
                >
                  <div><strong>{formatNumber(bookings.length)}</strong><span>Total</span></div>
                </div>
                <span className="floating-bubble bubble-one" aria-hidden="true">{statusLegend[0]?.percent ?? 0}%<small>{statusLegend[0]?.label ?? "No data"}</small></span>
                <span className="floating-bubble bubble-two" aria-hidden="true">{statusLegend[1]?.percent ?? 0}%<small>{statusLegend[1]?.label ?? "Pending"}</small></span>
              </div>
              <div className="legend">
                {statusLegend.length ? statusLegend.map((item) => (
                  <div key={item.label}><i className={item.color} aria-hidden="true" /><span>{item.label}</span><strong>{formatNumber(item.count)}</strong></div>
                )) : <div><i className="dim" aria-hidden="true" /><span>No bookings</span><strong>0</strong></div>}
              </div>
            </article>
          </section>

          <section className="bottom-grid">
            <article className="glass-card bookings-table">
              <div className="card-header table-title">
                <div><h3>Recent bookings</h3><p>Live activity from all businesses</p></div>
                <button className="text-button" onClick={() => handleNav("Bookings")}>View all bookings <Icon name="arrow" size={14} /></button>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr><th>Booking</th><th>Customer</th><th>Business</th><th>Service</th><th>Amount</th><th>Status</th><th /></tr>
                  </thead>
                  <tbody>
                    {filteredBookings.length ? filteredBookings.map((booking) => {
                      const customer = [booking.customer?.firstName, booking.customer?.lastName].filter(Boolean).join(" ") || "Customer"
                      const label = statusLabel(booking.status)
                      const color = statusColor(label)
                      return (
                        <tr key={booking.id}>
                          <td><strong>#{booking.id.slice(0, 8).toUpperCase()}</strong><span>{formatShortDate(booking.date)} · {booking.timeSlot}</span></td>
                          <td><div className={`table-avatar ${color}`}>{initials(customer)}</div><b>{customer}</b></td>
                          <td>{booking.business?.name ?? "—"}</td>
                          <td>{booking.service?.name ?? "—"}</td>
                          <td><strong>{formatCurrency(booking.totalPrice)}</strong></td>
                          <td><span className={`status ${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}><i />{label}</span></td>
                          <td><button aria-label={`Booking ${booking.id}`} onClick={() => void openBookingDetail(booking)}><Icon name="more" size={16} /></button></td>
                        </tr>
                      )
                    }) : (
                      <tr><td colSpan={7}><div className="admin-empty">No bookings found for this range.</div></td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </article>

            <div className="side-stack">
              <article className="glass-card verification-card">
                <div className="card-header">
                  <div><h3>Pending verification</h3><p>{pendingCount} businesses waiting</p></div>
                  <span className="count-badge">{pendingCount}</span>
                </div>
                {pendingBusinesses.length ? (
                  <div className="business-request">
                    <div className="business-mark"><Icon name="car" size={20} /></div>
                    <div><strong>{pendingBusinesses[0].name}</strong><span>{[pendingBusinesses[0].city, pendingBusinesses[0].state].filter(Boolean).join(", ") || "Location pending"} · Submitted {timeAgo(pendingBusinesses[0].createdAt)}</span></div>
                    <div className="request-actions">
                      <button onClick={() => void reviewBusiness(pendingBusinesses[0], "REJECT")} disabled={actionLoading === pendingBusinesses[0].id} className="reject" aria-label="Reject business"><Icon name="close" size={15} /></button>
                      <button onClick={() => void reviewBusiness(pendingBusinesses[0], "APPROVE")} disabled={actionLoading === pendingBusinesses[0].id} className="approve" aria-label="Approve business"><Icon name="check" size={15} /></button>
                    </div>
                  </div>
                ) : (
                  <div className="all-clear"><Icon name="check" /><span>All businesses reviewed</span></div>
                )}
                <button className="review-button" onClick={() => setDialog("verification")}>Review all applications <Icon name="chevron" size={14} /></button>
              </article>
              <article className="glass-card quick-card">
                <div className="card-header"><div><h3>Quick actions</h3><p>Jump straight to work</p></div></div>
                <div className="quick-actions">
                  <button onClick={() => openCreate("BUSINESS")}><span className="quick-orb q-blue"><Icon name="building" size={18} /></span><b>Add business</b></button>
                  <button onClick={() => openCreate("ADMIN")}><span className="quick-orb q-violet"><Icon name="users" size={18} /></span><b>Add admin</b></button>
                  <button onClick={() => { setReportJob(null); setDialog("report") }}><span className="quick-orb q-cyan"><Icon name="download" size={18} /></span><b>Export data</b></button>
                </div>
              </article>
            </div>
          </section>
          </>
          )}
        </div>

        {dialog === "booking" ? (
          <DialogShell title="Booking details" subtitle={selectedBooking ? `#${selectedBooking.id.slice(0, 8).toUpperCase()}` : undefined} onClose={() => setDialog(null)}>
            {actionLoading === "booking-detail" ? <div className="admin-state">Loading booking details…</div> : null}
            {selectedBooking ? (
              <div className="admin-detail-grid">
                <div><span>Status</span><strong>{statusLabel(selectedBooking.status)}</strong></div>
                <div><span>Date</span><strong>{formatShortDate(selectedBooking.date)} · {selectedBooking.timeSlot}</strong></div>
                <div><span>Customer</span><strong>{[selectedBooking.customer?.firstName, selectedBooking.customer?.lastName].filter(Boolean).join(" ") || "Customer"}</strong></div>
                <div><span>Customer email</span><strong>{selectedBooking.customer?.user?.email ?? "—"}</strong></div>
                <div><span>Phone</span><strong>{selectedBooking.customer?.phone ?? "—"}</strong></div>
                <div><span>Business</span><strong>{selectedBooking.business?.name ?? "—"}</strong></div>
                <div><span>Owner email</span><strong>{selectedBooking.business?.owner?.email ?? "—"}</strong></div>
                <div><span>Service</span><strong>{selectedBooking.service?.name ?? "—"}</strong></div>
                <div><span>Vehicle</span><strong>{[selectedBooking.vehicle?.make, selectedBooking.vehicle?.model].filter(Boolean).join(" ") || "—"}</strong></div>
                <div><span>Plate</span><strong>{selectedBooking.vehicle?.licensePlate ?? "—"}</strong></div>
                <div><span>Payment</span><strong>{selectedBooking.payment?.status ?? "—"}</strong></div>
                <div><span>Total</span><strong>{formatCurrency(selectedBooking.totalPrice)}</strong></div>
                {selectedBooking.review ? <div className="full"><span>Review</span><strong>{selectedBooking.review.rating ?? "—"}/5 · {selectedBooking.review.comment ?? "No comment"}</strong></div> : null}
                {selectedBooking.notes ? <div className="full"><span>Notes</span><strong>{selectedBooking.notes}</strong></div> : null}
              </div>
            ) : <div className="admin-empty">Booking details are unavailable.</div>}
            {selectedBooking ? (
              <div className="admin-dialog-actions">
                <button className="secondary-button" onClick={() => void cancelBooking(selectedBooking)} disabled={actionLoading === selectedBooking.id || selectedBooking.status === "CANCELLED"}>
                  {selectedBooking.status === "CANCELLED" ? "Booking cancelled" : "Cancel booking"}
                </button>
                {selectedBooking.payment?.id && selectedBooking.payment.status === "COMPLETED" ? (
                  <button className="ghost-button" onClick={() => void refundPayment(selectedBooking.payment?.id ?? "")} disabled={actionLoading === selectedBooking.payment?.id}>Refund payment</button>
                ) : null}
              </div>
            ) : null}
          </DialogShell>
        ) : null}

        {dialog === "insights" ? (
          <DialogShell title="Booking insights" subtitle={`Live booking data · last ${range}`} onClose={() => setDialog(null)} wide>
            <div className="admin-insight-grid">
              <div><span>Total bookings</span><strong>{formatNumber(bookings.length)}</strong></div>
              <div><span>Booking value</span><strong>{formatCurrency(windowRevenue, true)}</strong></div>
              <div><span>Average value</span><strong>{formatCurrency(averageBookingValue)}</strong></div>
              <div><span>Top business</span><strong>{topBusiness?.[0] ?? "—"}</strong></div>
            </div>
            <div className="admin-progress-list">
              {statusLegend.length ? statusLegend.map((item) => (
                <div key={item.label}>
                  <span><i className={item.color} aria-hidden="true" />{item.label}</span>
                  <div><b style={{ width: `${item.percent}%` }} /></div>
                  <strong>{formatNumber(item.count)}</strong>
                </div>
              )) : <div className="admin-empty">No bookings in this range.</div>}
            </div>
          </DialogShell>
        ) : null}

        {dialog === "create" ? (
          <DialogShell
            title={`Add ${userRoleLabel(createRole).toLowerCase()}`}
            subtitle={createRoleLocked ? "Create a customer account." : "Create an account and assign its starting role."}
            onClose={() => setDialog(null)}
          >
            <form className="admin-form" onSubmit={(event) => void submitCreate(event)}>
              {createRoleLocked ? (
                <div className="admin-field">
                  <span className="admin-field-label">Role</span>
                  <div className="admin-locked-value">Customer</div>
                </div>
              ) : (
                <div className="admin-field">
                  <label htmlFor="create-role">Role</label>
                  <select id="create-role" value={createRole} onChange={(event) => setCreateRole(event.target.value as UserRole)}>
                    <option value="CUSTOMER">Customer</option>
                    <option value="BUSINESS">Business</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
              )}
              <div className="admin-field-grid">
                <div className="admin-field">
                  <label htmlFor="create-first-name">First name</label>
                  <input id="create-first-name" value={createForm.firstName} onChange={(event) => setCreateForm((current) => ({ ...current, firstName: event.target.value }))} placeholder="First name" maxLength={50} required />
                </div>
                <div className="admin-field">
                  <label htmlFor="create-last-name">Last name</label>
                  <input id="create-last-name" value={createForm.lastName} onChange={(event) => setCreateForm((current) => ({ ...current, lastName: event.target.value }))} placeholder="Last name" maxLength={50} required />
                </div>
              </div>
              <div className="admin-field">
                <label htmlFor="create-email">Email</label>
                <input id="create-email" type="email" value={createForm.email} onChange={(event) => setCreateForm((current) => ({ ...current, email: event.target.value }))} placeholder="name@example.com" required />
              </div>
              <div className="admin-field-grid">
                <div className="admin-field">
                  <label htmlFor="create-password">Password</label>
                  <div className="admin-input-shell">
                    <input id="create-password" name="new-password" type={showCreatePassword ? "text" : "password"} autoComplete="new-password" value={createForm.password} onChange={(event) => setCreateForm((current) => ({ ...current, password: event.target.value }))} placeholder="8+ characters, upper, lower, number" minLength={8} maxLength={128} pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}" title="Use at least 8 characters with an uppercase letter, lowercase letter, and number." required />
                    <button
                      className="admin-password-toggle"
                      type="button"
                      aria-label={showCreatePassword ? "Hide password" : "Show password"}
                      aria-pressed={showCreatePassword}
                      title={showCreatePassword ? "Hide password" : "Show password"}
                      onClick={() => setShowCreatePassword((current) => !current)}
                    >
                      <i className={`fa-solid ${showCreatePassword ? "fa-eye-slash" : "fa-eye"}`} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="admin-field">
                  <label htmlFor="create-phone">Phone <small>optional</small></label>
                  <input id="create-phone" value={createForm.phone} onChange={(event) => setCreateForm((current) => ({ ...current, phone: event.target.value }))} placeholder="+233..." pattern="[\d\s+\-()]{10,}" title="Use at least 10 digits or phone characters." />
                </div>
              </div>
              <button className="primary-button" type="submit" disabled={actionLoading === "create"}>
                {actionLoading === "create" ? "Creating…" : `Create ${userRoleLabel(createRole).toLowerCase()} account`}
              </button>
            </form>
          </DialogShell>
        ) : null}

        {dialog === "report" ? (
          <DialogShell title="Export report" subtitle={`Generate a CSV job for the last ${range}`} className="report-dialog" onClose={() => setDialog(null)}>
            <div className="report-types">
              {(["bookings", "revenue", "businesses", "users"] as AdminReportType[]).map((type) => (
                <button key={type} className={reportType === type ? "selected" : ""} onClick={() => setReportType(type)}>{type}</button>
              ))}
            </div>
            <div className="admin-dialog-actions align-end">
              <button className="primary-button" onClick={() => void submitReport()} disabled={actionLoading === "report"}>
                {actionLoading === "report" ? "Generating…" : "Generate report"}
              </button>
            </div>
            {reportJob ? (
              <div className="report-result">
                <strong>{reportJob.type} report</strong>
                <span>Job {reportJob.jobId} · {reportJob.status.toLowerCase()}</span>
                {reportJob.downloadUrl ? <a href={reportJob.downloadUrl}>Download CSV</a> : <small>A download link will be available when processing completes.</small>}
              </div>
            ) : null}
            {featureLoading === "report" ? <div className="admin-state">Loading report jobs…</div> : null}
            {reportJobs.length ? (
              <div className="admin-list">
                {reportJobs.map((job) => (
                  <div className="admin-list-row" key={job.jobId}>
                    <span><strong>{job.type}</strong><small>{timeAgo(job.createdAt)}</small></span>
                    <span>{job.rowcount ?? 0} rows</span>
                    <span className={`status ${job.status.toLowerCase()}`}><i />{statusLabel(job.status)}</span>
                    {job.downloadUrl ? <a href={job.downloadUrl}>Download</a> : <button onClick={() => void checkReportJob(job)} disabled={actionLoading === job.jobId}>{actionLoading === job.jobId ? "Checking" : "Check"}</button>}
                  </div>
                ))}
              </div>
            ) : null}
          </DialogShell>
        ) : null}

        {dialog === "notifications" ? (
          <DialogShell title="Notifications" subtitle={`${notifications.length} unread admin notifications`} onClose={() => setDialog(null)} wide>
            <div className="admin-dialog-actions">
              <button className="secondary-button" onClick={() => void markAllRead()} disabled={actionLoading === "notifications"}>Mark all read</button>
            </div>
            <div className="admin-list">
              {notifications.length ? notifications.map((notification) => (
                <button className="admin-list-row" key={notification.id} onClick={() => void markNotice(notification)} disabled={actionLoading === notification.id}>
                  <span><strong>{notification.title}</strong><small>{notification.body}</small></span>
                  <span>{notification.channel}</span>
                  <span>{timeAgo(notification.createdAt)}</span>
                  <Icon name="chevron" size={15} />
                </button>
              )) : <div className="admin-empty">You&apos;re all caught up.</div>}
            </div>
          </DialogShell>
        ) : null}

        {dialog === "user-detail" && selectedUser ? (
          <DialogShell
            title={[selectedUser.customer?.firstName, selectedUser.customer?.lastName].filter(Boolean).join(" ") || selectedUser.business?.name || selectedUser.email}
            subtitle={selectedUser.email}
            onClose={() => setDialog(null)}
            wide
          >
            {actionLoading === "user-detail" ? <div className="admin-state">Loading full profile…</div> : null}
            <div className="payment-detail-grid">
              <div><span>Role</span><strong>{userRoleLabel(selectedUser.role)}</strong></div>
              <div><span>Status</span><strong><span className={`status ${selectedUser.isActive ? "success" : "failed"}`}><i />{selectedUser.isActive ? "Active" : "Inactive"}</span></strong></div>
              <div><span>Email verification</span><strong>{selectedUser.emailVerified ? "Verified" : "Unverified"}</strong></div>
              <div><span>Last login</span><strong>{timeAgo(selectedUser.lastLoginAt)}</strong></div>
              <div><span>Joined</span><strong>{formatShortDate(selectedUser.createdAt)}</strong></div>
              <div><span>Account ID</span><strong>{selectedUser.id.slice(0, 8).toUpperCase()}</strong></div>
            </div>
            <h4 className="payment-section-title">Linked profile</h4>
            <div className="admin-detail-grid">
              <div><span>Vehicles</span><strong>{formatNumber(selectedUser.customer?.vehicleCount)}</strong></div>
              <div><span>Bookings</span><strong>{formatNumber(selectedUser.customer?.bookingCount ?? selectedUser.business?.bookingCount)}</strong></div>
              <div><span>Services</span><strong>{formatNumber(selectedUser.business?.serviceCount)}</strong></div>
              <div><span>Reviews</span><strong>{formatNumber(selectedUser.customer?.reviewCount ?? selectedUser.business?.reviewCount)}</strong></div>
              <div><span>Favorites</span><strong>{formatNumber(selectedUser.customer?.favoriteCount)}</strong></div>
              <div><span>Phone</span><strong>{selectedUser.customer?.phone ?? "Not provided"}</strong></div>
            </div>
            {selectedUser.customer?.vehicles?.length ? (
              <>
                <h4 className="payment-section-title">Vehicles</h4>
                <div className="admin-list">
                  {selectedUser.customer.vehicles.map((vehicle) => (
                    <div className="admin-list-row" key={vehicle.id}>
                      <span><strong>{[vehicle.make, vehicle.model].filter(Boolean).join(" ") || "Vehicle"}</strong><small>{vehicle.licensePlate ?? "No plate"}</small></span>
                      <span>{[vehicle.year, vehicle.color].filter(Boolean).join(" · ") || "—"}</span>
                      <span>{vehicle.type ?? vehicle.size ?? "—"}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
            {selectedUser.customer?.recentBookings?.length ? (
              <>
                <h4 className="payment-section-title">Recent bookings</h4>
                <div className="admin-list">
                  {selectedUser.customer.recentBookings.map((booking) => (
                    <div className="admin-list-row" key={booking.id}>
                      <span><strong>{booking.service?.name ?? "Service"}</strong><small>{booking.business?.name ?? "Lumina booking"}</small></span>
                      <span>{formatCurrency(booking.totalPrice)}</span>
                      <span className={`status ${statusTone(booking.status)}`}><i />{statusLabel(booking.status ?? "")}</span>
                      <span>{formatShortDate(booking.date ?? booking.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
            {selectedUser.business?.services?.length ? (
              <>
                <h4 className="payment-section-title">Services</h4>
                <div className="admin-list">
                  {selectedUser.business.services.map((service) => (
                    <div className="admin-list-row" key={service.id}>
                      <span><strong>{service.name ?? "Service"}</strong><small>{service.category ?? "Uncategorized"}</small></span>
                      <span>{formatCurrency(service.basePrice)}</span>
                      <span>{service.durationMinutes ? `${service.durationMinutes} min` : "—"}</span>
                      <span className={`status ${service.isActive ? "success" : "warning"}`}><i />{service.isActive ? "Active" : "Inactive"}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
            <div className="admin-dialog-actions">
              <button className="primary-button btn-gradient" onClick={() => openUserEdit(selectedUser)}>Edit user</button>
              {selectedUser.isActive ? (
                <button
                  className="reject deactivate-user-button"
                  onClick={() => requestUserDeactivation(selectedUser)}
                  disabled={actionLoading === selectedUser.id}
                  aria-disabled={isOwnAccount(selectedUser, profile)}
                  title={isOwnAccount(selectedUser, profile) ? "You can't deactivate your own account" : undefined}
                >
                  {isOwnAccount(selectedUser, profile) ? "Your account" : "Deactivate user"}
                </button>
              ) : (
                <button className="secondary-button btn-gradient-outline" onClick={() => void activateUser(selectedUser)} disabled={actionLoading === selectedUser.id}>Activate user</button>
              )}
              <button className="secondary-button" onClick={() => setDialog(null)}>Close</button>
            </div>
          </DialogShell>
        ) : null}

        {dialog === "user-edit" && selectedUser ? (
          <DialogShell title="Edit user" subtitle={selectedUser.email} onClose={() => setDialog(null)}>
            <form className="admin-form" onSubmit={(event) => void submitUserEdit(event)}>
              <div className="admin-field">
                <label htmlFor="edit-user-role">Role</label>
                <select id="edit-user-role" value={userEditForm.role} onChange={(event) => setUserEditForm((current) => ({ ...current, role: event.target.value as UserRole }))}>
                  <option value="CUSTOMER">Customer</option>
                  <option value="BUSINESS">Business</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <div className="admin-field-grid">
                <div className="admin-field">
                  <label htmlFor="edit-user-first-name">First name</label>
                  <input id="edit-user-first-name" value={userEditForm.firstName} onChange={(event) => setUserEditForm((current) => ({ ...current, firstName: event.target.value }))} placeholder="First name" maxLength={50} />
                </div>
                <div className="admin-field">
                  <label htmlFor="edit-user-last-name">Last name</label>
                  <input id="edit-user-last-name" value={userEditForm.lastName} onChange={(event) => setUserEditForm((current) => ({ ...current, lastName: event.target.value }))} placeholder="Last name" maxLength={50} />
                </div>
              </div>
              <div className="admin-field">
                <label htmlFor="edit-user-phone">Phone</label>
                <input id="edit-user-phone" value={userEditForm.phone} onChange={(event) => setUserEditForm((current) => ({ ...current, phone: event.target.value }))} placeholder="+233..." pattern="[\d\s+\-()]{10,}" title="Use at least 10 digits or phone characters." />
              </div>
              <p className="dialog-note">Changing a role creates or removes the linked customer or business profile. Some profiles with bookings or services cannot be removed automatically.</p>
              <div className="admin-dialog-actions">
                <button className="primary-button btn-gradient" type="submit" disabled={actionLoading === selectedUser.id}>{actionLoading === selectedUser.id ? "Saving…" : "Save changes"}</button>
                <button className="secondary-button" type="button" onClick={() => setDialog(null)}>Cancel</button>
              </div>
            </form>
          </DialogShell>
        ) : null}

        {dialog === "deactivate-user" && selectedUser ? (
          <DialogShell className="deactivate-dialog" title={`Deactivate ${accountName(selectedUser)}?`} subtitle={selectedUser.email} onClose={() => setDialog(null)}>
            <form className="admin-form deactivate-form" onSubmit={(event) => { event.preventDefault(); void confirmUserDeactivation() }}>
              <p className="deactivate-impact" id="deactivate-user-impact">
                <span className="deactivate-impact-icon" aria-hidden="true"><Icon name="shield" size={18} /></span>
                <span><strong>{accountName(selectedUser)}</strong> will be signed out of all active sessions and unable to sign in until reactivated.</span>
              </p>
              <div className="admin-field">
                <label htmlFor="deactivate-user-reason">Reason</label>
                <textarea id="deactivate-user-reason" value={userReason} onChange={(event) => setUserReason(event.target.value)} placeholder="e.g. Duplicate account" maxLength={500} aria-describedby="deactivate-user-impact" required />
              </div>
              <p className="dialog-note">Future pending and confirmed bookings are cancelled. Linked businesses are also deactivated. Cancelled bookings cannot be restored here.</p>
              <div className="admin-dialog-actions align-end">
                <button className="secondary-button" type="button" onClick={() => setDialog(null)}>Cancel</button>
                <button className="reject deactivate-confirm" type="submit" disabled={actionLoading === selectedUser.id || isOwnAccount(selectedUser, profile)}>{actionLoading === selectedUser.id ? "Deactivating…" : "Deactivate account"}</button>
              </div>
            </form>
          </DialogShell>
        ) : null}

        {dialog === "verification" ? (
          <DialogShell title="Verification queue" subtitle={`${pendingCount} businesses awaiting review`} onClose={() => setDialog(null)} wide>
            <div className="admin-list">
              {pendingBusinesses.length ? pendingBusinesses.map((business) => (
                <div className="admin-list-row" key={business.id}>
                  <span><strong>{business.name}</strong><small>{[business.city, business.state].filter(Boolean).join(", ") || "Location pending"}</small></span>
                  <span>{business.owner?.email ?? "No owner email"}</span>
                  <span>{timeAgo(business.createdAt)}</span>
                  <span className="admin-row-actions">
                    <button className="reject" onClick={() => void reviewBusiness(business, "REJECT")} disabled={actionLoading === business.id} aria-label={`Reject ${business.name}`}><Icon name="close" size={15} /></button>
                    <button className="approve" onClick={() => void reviewBusiness(business, "APPROVE")} disabled={actionLoading === business.id} aria-label={`Approve ${business.name}`}><Icon name="check" size={15} /></button>
                    <button onClick={() => void deactivateBusiness(business)} disabled={actionLoading === business.id} aria-label={`Deactivate ${business.name}`}><Icon name="settings" size={15} /></button>
                  </span>
                </div>
              )) : <div className="admin-empty">All businesses have been reviewed.</div>}
            </div>
          </DialogShell>
        ) : null}

        {dialog === "business" && selectedBusiness ? (
          <DialogShell title={selectedBusiness.name} subtitle={selectedBusiness.owner?.email ?? "Business profile"} onClose={() => setDialog(null)} wide>
            <div className="payment-detail-grid">
              <div><span>Verification</span><strong><span className={`status ${statusTone(selectedBusiness.verificationStatus)}`}><i />{statusLabel(selectedBusiness.verificationStatus)}</span></strong></div>
              <div><span>Account</span><strong><span className={`status ${selectedBusiness.isActive ? "success" : "failed"}`}><i />{selectedBusiness.isActive ? "Active" : "Inactive"}</span></strong></div>
              <div><span>Owner</span><strong>{selectedBusiness.owner?.email ?? "No owner email"}</strong></div>
              <div><span>Email</span><strong>{selectedBusiness.email ?? "—"}</strong></div>
              <div><span>Phone</span><strong>{selectedBusiness.phone ?? "—"}</strong></div>
              <div><span>Location</span><strong>{[selectedBusiness.city, selectedBusiness.state].filter(Boolean).join(", ") || "Location pending"}</strong></div>
              <div><span>Joined</span><strong>{formatShortDate(selectedBusiness.createdAt)}</strong></div>
              <div><span>Revenue</span><strong>{formatCurrency(selectedBusiness.totalRevenue, true)}</strong></div>
            </div>
            {selectedBusiness.rejectionReason ? <p className="dialog-note">Rejection reason: {selectedBusiness.rejectionReason}</p> : null}
            <h4 className="payment-section-title">Business services</h4>
            <div className="admin-list">
              {selectedBusiness.services?.length ? selectedBusiness.services.map((service) => (
                <div className="admin-list-row" key={service.id}>
                  <span><strong>{service.name}</strong><small>{service.isActive === false ? "Inactive service" : "Active service"}</small></span>
                  <span>{formatCurrency(service.basePrice, true)}</span>
                  <span>{selectedBusiness._count?.bookings ?? 0} bookings</span>
                  <span>{selectedBusiness._count?.services ?? selectedBusiness.services?.length ?? 0} total services</span>
                </div>
              )) : <div className="admin-empty">This business has not listed any services yet.</div>}
            </div>
            <div className="admin-dialog-actions">
              {selectedBusiness.verificationStatus === "PENDING" ? (
                <>
                  <button className="reject" onClick={() => void reviewBusiness(selectedBusiness, "REJECT")} disabled={actionLoading === selectedBusiness.id}>Reject</button>
                  <button className="approve" onClick={() => void reviewBusiness(selectedBusiness, "APPROVE")} disabled={actionLoading === selectedBusiness.id}>Approve</button>
                </>
              ) : null}
              {selectedBusiness.isActive ? (
                <button className="reject" onClick={() => void deactivateBusiness(selectedBusiness)} disabled={actionLoading === selectedBusiness.id}>Deactivate</button>
              ) : null}
              <button className="secondary-button" type="button" onClick={() => setDialog(null)}>Close</button>
            </div>
          </DialogShell>
        ) : null}


        {dialog === "payment" && selectedPayment ? (
          <DialogShell title={`Payment #${selectedPayment.id.slice(0, 8).toUpperCase()}`} subtitle="Full payment record and refund history" onClose={() => setDialog(null)} wide>
            <div className="payment-detail-grid">
              <div><span>Amount</span><strong>{formatCurrency(selectedPayment.amount)}</strong></div>
              <div><span>Status</span><strong><span className={`status ${statusTone(selectedPayment.status)}`}><i />{statusLabel(selectedPayment.status)}</span></strong></div>
              <div><span>Method</span><strong>{selectedPayment.method ?? "—"}</strong></div>
              <div><span>Created</span><strong>{formatShortDate(selectedPayment.createdAt)}</strong></div>
              <div><span>Customer</span><strong>{[selectedPayment.booking.customer?.firstName, selectedPayment.booking.customer?.lastName].filter(Boolean).join(" ") || "Customer"}</strong></div>
              <div><span>Business</span><strong>{selectedPayment.booking.business?.name ?? "—"}</strong></div>
              <div><span>Service</span><strong>{selectedPayment.booking.service?.name ?? "—"}</strong></div>
              <div><span>Transaction</span><strong>{selectedPayment.transactionId ?? "—"}</strong></div>
            </div>
            <div className="admin-dialog-actions">
              <button className="primary-button btn-gradient" onClick={() => setDialog("refund")} disabled={selectedPayment.status !== "COMPLETED"}>Refund payment</button>
              <button className="secondary-button" onClick={() => setDialog(null)}>Close</button>
            </div>
            <h4 className="payment-section-title">Refund history</h4>
            <div className="admin-list">
              {selectedPayment.refunds.length ? selectedPayment.refunds.map((refund) => (
                <div className="admin-list-row" key={refund.id}>
                  <span><strong>#{refund.id.slice(0, 8).toUpperCase()}</strong><small>{refund.reason}</small></span>
                  <span>{formatCurrency(refund.amountCents / 100)}</span>
                  <span className={`status ${statusTone(refund.status)}`}><i />{statusLabel(refund.status)}</span>
                  <span>{formatShortDate(refund.createdAt)}</span>
                </div>
              )) : <div className="admin-empty">No refunds recorded for this payment.</div>}
            </div>
          </DialogShell>
        ) : null}

        {dialog === "refund" && selectedPayment ? (
          <DialogShell title="Refund payment" subtitle={`Payment #${selectedPayment.id.slice(0, 8).toUpperCase()}`} onClose={() => setDialog(null)}>
            <form className="admin-form" onSubmit={(event) => void submitRefund(event)}>
              <div className="admin-field">
                <label htmlFor="refund-reason">Reason</label>
                <textarea id="refund-reason" value={refundForm.reason} onChange={(event) => setRefundForm((current) => ({ ...current, reason: event.target.value }))} placeholder="Why is this payment being refunded?" maxLength={500} required />
              </div>
              <div className="admin-field">
                <label htmlFor="refund-amount">Amount in cents (optional)</label>
                <input id="refund-amount" type="number" min={1} max={Math.round(Number(selectedPayment.amount) * 100)} value={refundForm.amountCents} onChange={(event) => setRefundForm((current) => ({ ...current, amountCents: event.target.value }))} placeholder={`Full refund: ${Math.round(Number(selectedPayment.amount) * 100)} cents`} />
              </div>
              <p className="dialog-note">Leaving the amount empty issues a full refund. A partial refund marks the payment as partially refunded; the linked booking is still marked refunded by the backend.</p>
              <div className="admin-dialog-actions">
                <button className="primary-button btn-gradient" type="submit" disabled={actionLoading === selectedPayment.id}>{actionLoading === selectedPayment.id ? "Processing…" : "Process refund"}</button>
                <button className="secondary-button" type="button" onClick={() => setDialog("payment")}>Cancel</button>
              </div>
            </form>
          </DialogShell>
        ) : null}

        {dialog === "audit-detail" && selectedAudit ? (
          <DialogShell title={selectedAudit.action.replaceAll("_", " ")} subtitle="Audit entry" onClose={() => setDialog(null)} wide>
            <div className="admin-detail-grid">
              <div><span>Action</span><strong>{selectedAudit.action}</strong></div>
              <div><span>Entity</span><strong>{selectedAudit.entityType ?? selectedAudit.entity ?? "Record"}</strong></div>
              <div><span>Entity ID</span><strong>{selectedAudit.entityId ?? "Not recorded"}</strong></div>
              <div><span>Actor</span><strong>{selectedAudit.actorId ?? "System"}</strong></div>
              <div><span>Recorded</span><strong>{formatShortDate(selectedAudit.createdAt)}</strong></div>
              <div><span>Age</span><strong>{timeAgo(selectedAudit.createdAt)}</strong></div>
              <div className="full audit-metadata">
                <span>Metadata</span>
                {selectedAudit.metadata && Object.keys(selectedAudit.metadata).length ? (
                  <dl className="audit-metadata-list">
                    {Object.entries(selectedAudit.metadata).map(([key, value]) => (
                      <div className="audit-metadata-item" key={key}>
                        <dt>{auditMetadataLabel(key)}</dt>
                        <dd><AuditMetadataValue value={value} /></dd>
                      </div>
                    ))}
                  </dl>
                ) : <p className="audit-metadata-empty">No metadata recorded for this entry.</p>}
              </div>
            </div>
            <div className="admin-dialog-actions align-end">
              <button className="primary-button btn-gradient" onClick={() => setDialog(null)}>Close</button>
            </div>
          </DialogShell>
        ) : null}

        {dialog === "help-feature" && selectedHelpFeature ? (
          <DialogShell title={selectedHelpFeature.title} subtitle="Quick reference" onClose={() => setDialog(null)}>
            <p className="help-feature-summary">{selectedHelpFeature.summary}</p>
            <ol className="help-feature-steps">
              {selectedHelpFeature.how.map((step) => <li key={step}>{step}</li>)}
            </ol>
            <p className="help-feature-tip"><Icon name="shield" size={16} /><span>{selectedHelpFeature.tip}</span></p>
            <div className="admin-dialog-actions align-end">
              <button className="primary-button btn-gradient" onClick={() => setDialog(null)}>Got it</button>
            </div>
          </DialogShell>
        ) : null}

        {dialog === "logout" ? (
          <DialogShell title="Sign out of Lumina?" subtitle="End your current admin session." className="logout-dialog" onClose={() => setDialog(null)}>
            <div className="logout-dialog-panel">
              <div className="logout-dialog-mark" aria-hidden="true"><Icon name="logout" size={24} /></div>
              <div className="logout-dialog-copy">
                <strong>You&apos;ll need to sign in again</strong>
                <p>You&apos;ll be returned to the sign-in screen.</p>
              </div>
            </div>
            <div className="admin-dialog-actions align-end">
              <button className="secondary-button" onClick={() => setDialog(null)}>Cancel</button>
              <button className="primary-button" onClick={() => void signOut()}>Sign out</button>
            </div>
          </DialogShell>
        ) : null}
      </main>
    </div>
  )
}
