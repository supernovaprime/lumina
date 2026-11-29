"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"

import { LuminaSvg } from "@/components/lumina-svg"
import { useRouteLoading } from "@/components/route-loading"
import { ThemeToggle } from "@/components/theme-toggle"
import { toast } from "@/components/toast"
import { ApiError } from "@/lib/api"
import {
  activateAdminUser,
  cancelAdminBooking,
  createAdminActivity,
  createAdminUser,
  deactivateAdminBusiness,
  deactivateAdminUser,
  deleteAdminAvatar,
  deleteAdminReview,
  generateAdminReport,
  getAdminBookingDetail,
  getAdminDashboard,
  getAdminProfile,
  getAdminReportStatus,
  getAuditLog,
  hideAdminReview,
  getAdminPayment,
  listAdminActivity,
  listAdminBookings,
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
  uploadAdminAvatar,
  verifyAdminBusiness,
  type AdminActivityLog,
  type AdminPaymentDetail,
  type AdminPaymentSummary,
  type ApiListMeta,
  type AdminAuditLog,
  type AdminBookingDetail,
  type AdminBookingSummary,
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

type DialogName =
  | "settings" | "bookings" | "booking" | "insights" | "verification"
  | "customers" | "create" | "report" | "notifications" | "activity"
  | "users" | "reviews" | "audit" | "payments" | "payment" | "refund" | "help" | "logout"

type CreateForm = {
  email: string
  password: string
  firstName: string
  lastName: string
  phone: string
}

const ACTIVITY_PAGE_SIZE = 25
const PAYMENT_PAGE_SIZE = 25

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

function statusTone(status: string | null | undefined) {
  const value = (status ?? "").toLowerCase()
  if (["success", "completed", "confirmed", "refunded"].includes(value)) return "success"
  if (["failed", "failure", "cancelled", "canceled", "no_show"].includes(value)) return "failed"
  if (["warning", "pending", "partial_refunded"].includes(value)) return "warning"
  if (["info", "processing", "in_progress"].includes(value)) return "info"
  return "info"
}

function formatCurrency(value: number | string | null | undefined, compact = false) {
  const amount = Number(value ?? 0)
  const sign = amount < 0 ? "-" : ""
  const absolute = Math.abs(amount)

  if (compact) {
    for (const [size, suffix] of [[1_000_000_000, "B"], [1_000_000, "M"], [1_000, "K"]] as const) {
      if (absolute >= size) return `${sign}GHC ${(absolute / size).toFixed(1).replace(/\.0$/, "")}${suffix}`
    }
    return `${sign}GHC ${absolute.toFixed(absolute % 1 === 0 ? 0 : 1)}`
  }

  const [whole, cents] = absolute.toFixed(2).split(".")
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  return `${sign}GHC ${grouped}.${cents}`
}

function formatNumber(value: number | null | undefined) {
  return new Intl.NumberFormat("en-US").format(value ?? 0)
}

function formatShortDate(value: string | null | undefined) {
  if (!value) return "—"
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" })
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
    <div className={`orb-icon ${tone}`}>
      <div className="orb-shine" />
      <Icon name={icon} size={23} />
    </div>
  )
}

function DialogShell({ title, subtitle, onClose, children, wide = false }: {
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}) {
  return (
    <div className="admin-dialog-layer">
      <button className="admin-dialog-backdrop" onClick={onClose} aria-label="Close dialog" />
      <section className={`admin-dialog ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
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
  const [active, setActive] = useState("Overview")
  const [range, setRange] = useState("30 days")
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
  const [customers, setCustomers] = useState<AdminUserSummary[]>([])
  const [users, setUsers] = useState<AdminUserSummary[]>([])
  const [activity, setActivity] = useState<AdminActivityLog[]>([])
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
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([])
  const [reportJobs, setReportJobs] = useState<AdminReportJob[]>([])
  const [reportJob, setReportJob] = useState<AdminReportJob | null>(null)
  const [reportType, setReportType] = useState<AdminReportType>("revenue")
  const [createRole, setCreateRole] = useState<"BUSINESS" | "ADMIN">("BUSINESS")
  const [createForm, setCreateForm] = useState<CreateForm>({ email: "", password: "", firstName: "", lastName: "", phone: "" })
  const [profileForm, setProfileForm] = useState({ name: "", currentPassword: "", newPassword: "", avatarUrl: "" })
  const searchRef = useRef<HTMLInputElement>(null)
  const loadingToastRef = useRef<number | null>(null)
  const activityLoadingToastRef = useRef<number | null>(null)
  const paymentLoadingToastRef = useRef<number | null>(null)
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
      const [metrics, profile, bookings, businesses, notifications] = await Promise.all([
        getAdminDashboard(),
        getAdminProfile(),
        listAdminBookings({ from, to, limit: 100 }),
        listAdminBusinesses({ status: "PENDING", limit: 100 }),
        listAdminUnreadNotifications(),
      ])

      setData({
        metrics,
        profile,
        bookings: bookings.data,
        businesses: businesses.data,
        notifications: notifications.data,
      })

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

  const topBusiness = useMemo(() => {
    const totals = new Map<string, number>()
    for (const booking of bookings) {
      const name = booking.business?.name || "Unknown business"
      totals.set(name, (totals.get(name) ?? 0) + Number(booking.totalPrice ?? 0))
    }
    return [...totals.entries()].sort((a, b) => b[1] - a[1])[0] ?? null
  }, [bookings])

  const averageBookingValue = bookings.length ? windowRevenue / bookings.length : 0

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
    try {
      await verifyAdminBusiness(business.id, action)
      toast.success(action === "APPROVE" ? "Business approved" : "Business rejected", {
        description: business.name,
      })
      await loadData(true)
    } catch (reviewError) {
      showActionError(reviewError, "Couldn't review business")
    } finally {
      setActionLoading(null)
    }
  }

  function openSettings() {
    setProfileForm({
      name: profile?.name ?? "",
      currentPassword: "",
      newPassword: "",
      avatarUrl: profile?.avatarUrl ?? "",
    })
    setDialog("settings")
  }

  async function openCustomers() {
    setDialog("customers")
    setActionLoading("customers")
    try {
      const result = await listAdminUsers({ role: "CUSTOMER", limit: 100 })
      setCustomers(result.data)
    } catch (customersError) {
      showActionError(customersError, "Couldn't load customers")
    } finally {
      setActionLoading(null)
    }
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

  function openCreate(role: "BUSINESS" | "ADMIN") {
    setCreateRole(role)
    setCreateForm({ email: "", password: "", firstName: "", lastName: "", phone: "" })
    setDialog("create")
  }

  async function loadFeature(name: DialogName, page = activityPage) {
    if (name === "activity") {
      if (activityLoadingToastRef.current !== null) toast.dismiss(activityLoadingToastRef.current)
      activityLoadingToastRef.current = toast.info("Loading activity", {
        description: `Fetching page ${page} of the activity ledger.`,
        duration: 0,
      })
    }
    setFeatureLoading(name)
    try {
      if (name === "activity") {
        const result = await listAdminActivity({ page, limit: ACTIVITY_PAGE_SIZE })
        setActivity(result.data)
        setActivityMeta({ page: result.meta.page, total: result.meta.total, totalPages: result.meta.totalPages })
        setActivityPage(page)
      } else if (name === "users") {
        setUsers((await listAdminUsers({ limit: 100 })).data)
      } else if (name === "reviews") {
        setReviews((await listAdminReviews({ limit: 100 })).data)
      } else if (name === "audit") {
        setAuditLogs((await getAuditLog({ limit: 100 })).data)
      } else if (name === "report") {
        setReportJobs((await listAdminReportJobs({ limit: 50 })).data)
      } else if (name === "payments") {
        const { from, to } = rangeInfo(range)
        const result = await listAdminBookings({ from, to, limit: 100 })
        setData((current) => ({ ...current, bookings: result.data }))
      }
    } catch (featureError) {
      showActionError(featureError, "Couldn't load this section")
    } finally {
      if (name === "activity" && activityLoadingToastRef.current !== null) {
        toast.dismiss(activityLoadingToastRef.current)
        activityLoadingToastRef.current = null
      }
      setFeatureLoading(null)
    }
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
    setActive(label)
    setMenuOpen(false)

    if (label === "Overview" || label === "Notifications" || label === "Activity" || label === "Payments") setDialog(null)
    else if (label === "Bookings") setDialog("bookings")
    else if (label === "Businesses") setDialog("verification")
    else if (label === "Customers") void openCustomers()
    else if (label === "Profile") openSettings()
    else if (label === "Help") setDialog("help")
    else {
      const name: DialogName = label === "Audit log" ? "audit" : label === "Reports" ? "report" : label.toLowerCase() as DialogName
      setDialog(name)
      void loadFeature(name)
    }

    if (label === "Activity") {
      setActivityPage(1)
      void loadFeature("activity", 1)
    }
    if (label === "Payments") {
      setPaymentPage(1)
      void loadPayments(1)
    }
  }

  async function submitCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { email, password, firstName, lastName, phone } = createForm
    if (!email || !password || !firstName || !lastName) {
      toast.warn("Missing details", { description: "Email, password, first name, and last name are required." })
      return
    }

    setActionLoading("create")
    try {
      const created = await createAdminUser({
        email,
        password,
        firstName,
        lastName,
        ...(phone ? { phone } : {}),
        role: createRole,
      })
      toast.success(createRole === "ADMIN" ? "Admin account created" : "Business account created", {
        description: created.email,
      })
      setDialog(null)
      await loadData(true)
    } catch (createError) {
      showActionError(createError, "Couldn't create account")
    } finally {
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

  async function saveAvatar() {
    const avatar = profileForm.avatarUrl.trim()
    if (!avatar) {
      toast.warn("Add an image URL first")
      return
    }

    setActionLoading("avatar")
    try {
      const result = await uploadAdminAvatar(avatar)
      setData((current) => current.profile ? {
        ...current,
        profile: { ...current.profile, avatarUrl: result.avatarUrl },
      } : current)
      toast.success("Avatar updated")
    } catch (avatarError) {
      showActionError(avatarError, "Couldn't update avatar")
    } finally {
      setActionLoading(null)
    }
  }

  async function removeAvatar() {
    setActionLoading("avatar")
    try {
      const result = await deleteAdminAvatar()
      setData((current) => current.profile ? {
        ...current,
        profile: { ...current.profile, avatarUrl: result.avatarUrl },
      } : current)
      setProfileForm((current) => ({ ...current, avatarUrl: "" }))
      toast.success("Avatar removed")
    } catch (avatarError) {
      showActionError(avatarError, "Couldn't remove avatar")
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
        description: job.downloadUrl ? "Your download is ready." : `Job ${job.jobId} is ${job.status.toLowerCase()}.`,
      })
    } catch (error) {
      showActionError(error, "Couldn't export report")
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
    } catch (reviewError) {
      showActionError(reviewError, "Couldn't delete review")
    } finally {
      setActionLoading(null)
    }
  }

  async function toggleUser(user: AdminUserSummary) {
    const nextActive = !user.isActive
    const reason = nextActive ? "" : window.prompt("Reason for deactivating this user", "Administrative action")
    if (!nextActive && !reason?.trim()) return

    setActionLoading(user.id)
    try {
      if (nextActive) await activateAdminUser(user.id)
      else await deactivateAdminUser(user.id, reason?.trim() || "Administrative action")
      setUsers((current) => current.map((item) => item.id === user.id ? { ...item, isActive: nextActive } : item))
      toast.success(nextActive ? "User activated" : "User deactivated")
      await loadData(true)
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
    <div className="app-shell">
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
            <div className="avatar avatar-header"><Image src={avatarSrc} alt={displayName} width={96} height={96} unoptimized /><span /></div>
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
                  <button className="secondary-button" onClick={() => void loadFeature("activity")} disabled={featureLoading === "activity"}>Refresh</button>
                </div>
              </section>
              <article className="glass-card activity-ledger-card">
                <div className="card-header">
                  <div><h3>Ledger</h3><p>{activityMeta.total} recorded entr{activityMeta.total === 1 ? "y" : "ies"}</p></div>
                </div>
                <div className="admin-list">
                  {activity.length ? activity.map((item, index) => (
                    <div className="admin-list-row" key={item.id ?? `${item.title}-${index}`}>
                      <span><strong>{item.title}</strong><small>{item.detail}</small></span>
                      <span>{item.source ?? "dashboard"}</span>
                      <span className={`status ${statusTone(item.status)}`}><i />{statusLabel(item.status)}</span>
                      <span>{timeAgo(item.createdAt)}</span>
                    </div>
                  )) : <div className="admin-empty">No activity logged yet.</div>}
                </div>
                <div className="activity-pagination">
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadFeature("activity", activityPage - 1)} disabled={activityPage <= 1 || featureLoading === "activity"}>Previous</button>
                  <span>Page {activityPage} of {Math.max(activityMeta.totalPages, 1)}</span>
                  <button className="secondary-button btn-gradient-outline" onClick={() => void loadFeature("activity", activityPage + 1)} disabled={activityPage >= activityMeta.totalPages || featureLoading === "activity"}>Next</button>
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
                  <span>Total volume</span>
                  <strong>{formatCurrency(paymentSummary.totalAmount)}</strong>
                  <small>{paymentMeta.total} matching payment{paymentMeta.total === 1 ? "" : "s"}</small>
                </article>
                <article className="glass-card payment-stat">
                  <span>Completed</span>
                  <strong>{formatCurrency(paymentSummary.completedAmount)}</strong>
                  <small>{paymentSummary.completedCount} settled payment{paymentSummary.completedCount === 1 ? "" : "s"}</small>
                </article>
                <article className="glass-card payment-stat">
                  <span>Refunded</span>
                  <strong>{formatCurrency(paymentSummary.refundedAmount)}</strong>
                  <small>{paymentSummary.refundedCount} refunded payment{paymentSummary.refundedCount === 1 ? "" : "s"}</small>
                </article>
                <article className="glass-card payment-stat">
                  <span>Needs attention</span>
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

          {active === "Notifications" || active === "Activity" || active === "Payments" ? null : (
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
              <div className="card-aurora" />
              <div className="kpi-head"><span>Total users</span><OrbIcon icon="users" tone="violet" /></div>
              <strong className="kpi-number">{formatNumber(metrics?.totalUsers)}</strong>
              <div className="kpi-foot"><span className="up">Live</span><span>Registered accounts</span></div>
              <div className="mini-graph violet">{chartValues.slice(-10).map((value, index) => <i key={index} style={{ height: `${Math.max(12, (value / chartMax) * 100)}%` }} />)}</div>
            </article>
            <article className="kpi-card business-card">
              <div className="card-aurora" />
              <div className="kpi-head"><span>Active businesses</span><OrbIcon icon="building" tone="blue" /></div>
              <strong className="kpi-number">{formatNumber(metrics?.activeBusinesses)}</strong>
              <div className="kpi-foot"><span className="up">Live</span><span>{pendingCount} awaiting review</span></div>
              <div className="orbit-stat"><div className="orbit-ring"><i /><i /><i /></div><b>{pendingCount}</b></div>
            </article>
            <article className="kpi-card bookings-card">
              <div className="card-aurora" />
              <div className="kpi-head"><span>Bookings · {range}</span><OrbIcon icon="calendar" tone="cyan" /></div>
              <strong className="kpi-number">{formatNumber(bookings.length)}</strong>
              <div className="kpi-foot"><span className="up">{formatNumber(metrics?.bookingsToday)} today</span><span>In selected range</span></div>
              <div className="spark-line">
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
              <div className="revenue-beam" />
              <div className="kpi-head"><span>Revenue · month to date</span><OrbIcon icon="card" tone="royal" /></div>
              <strong className="kpi-number">{formatCurrency(metrics?.revenueMTD, true)}</strong>
              <div className="kpi-foot"><span className="up">{formatCurrency(windowRevenue, true)}</span><span>In selected range</span></div>
              <div className="floating-coins"><i>GHC</i><i>GHC</i><i>GHC</i></div>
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
                <div className="axis-labels"><span>{formatCurrency(chartMax, true)}</span><span>{formatCurrency(chartMax * .75, true)}</span><span>{formatCurrency(chartMax * .5, true)}</span><span>{formatCurrency(chartMax * .25, true)}</span><span>GHC 0</span></div>
                <div className="grid-lines"><i /><i /><i /><i /><i /></div>
                <svg viewBox="0 0 760 230" preserveAspectRatio="none">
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
                <div className="donut-shadow" />
                <div className="donut-extrusion" />
                <div className="donut"><div><strong>{formatNumber(bookings.length)}</strong><span>TOTAL</span></div></div>
                <span className="floating-bubble bubble-one">{statusLegend[0]?.percent ?? 0}%<small>{statusLegend[0]?.label ?? "No data"}</small></span>
                <span className="floating-bubble bubble-two">{statusLegend[1]?.percent ?? 0}%<small>{statusLegend[1]?.label ?? "Pending"}</small></span>
              </div>
              <div className="legend">
                {statusLegend.length ? statusLegend.map((item) => (
                  <div key={item.label}><i className={item.color} /><span>{item.label}</span><strong>{formatNumber(item.count)}</strong></div>
                )) : <div><i className="dim" /><span>No bookings</span><strong>0</strong></div>}
              </div>
            </article>
          </section>

          <section className="bottom-grid">
            <article className="glass-card bookings-table">
              <div className="card-header table-title">
                <div><h3>Recent bookings</h3><p>Live activity from all businesses</p></div>
                <button className="text-button" onClick={() => setDialog("bookings")}>View all bookings <Icon name="arrow" size={14} /></button>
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

        {dialog === "settings" ? (
          <DialogShell title="Workspace settings" subtitle="Manage your administrator profile." onClose={() => setDialog(null)}>
            <form className="admin-form" onSubmit={(event) => void submitSettings(event)}>
              <div className="admin-field">
                <label htmlFor="admin-name">Display name</label>
                <input id="admin-name" value={profileForm.name} onChange={(event) => setProfileForm((current) => ({ ...current, name: event.target.value }))} placeholder="Your name" maxLength={100} />
              </div>
              <div className="admin-field-grid">
                <div className="admin-field">
                  <label htmlFor="admin-current-password">Current password</label>
                  <input id="admin-current-password" type="password" value={profileForm.currentPassword} onChange={(event) => setProfileForm((current) => ({ ...current, currentPassword: event.target.value }))} placeholder="Only for password changes" />
                </div>
                <div className="admin-field">
                  <label htmlFor="admin-new-password">New password</label>
                  <input id="admin-new-password" type="password" value={profileForm.newPassword} onChange={(event) => setProfileForm((current) => ({ ...current, newPassword: event.target.value }))} placeholder="At least 8 characters" minLength={8} />
                </div>
              </div>
              <button className="primary-button" type="submit" disabled={actionLoading === "settings"}>
                {actionLoading === "settings" ? "Saving…" : "Save settings"}
              </button>
            </form>
            <div className="admin-divider" />
            <div className="admin-avatar-row">
              <div className="avatar avatar-admin"><Image src={avatarSrc} alt={displayName} width={72} height={72} unoptimized /></div>
              <div className="admin-field">
                <label htmlFor="admin-avatar">Avatar image URL</label>
                <input id="admin-avatar" value={profileForm.avatarUrl} onChange={(event) => setProfileForm((current) => ({ ...current, avatarUrl: event.target.value }))} placeholder="https://example.com/avatar.png" />
              </div>
            </div>
            <div className="admin-dialog-actions">
              <button className="secondary-button" onClick={() => void saveAvatar()} disabled={actionLoading === "avatar"}>Save avatar</button>
              <button className="ghost-button" onClick={() => void removeAvatar()} disabled={actionLoading === "avatar"}>Remove avatar</button>
            </div>
          </DialogShell>
        ) : null}

        {dialog === "bookings" ? (
          <DialogShell title="Bookings" subtitle={`${bookings.length} bookings in the selected range`} onClose={() => setDialog(null)} wide>
            <div className="admin-list">
              {filteredBookings.length ? filteredBookings.map((booking) => {
                const customer = [booking.customer?.firstName, booking.customer?.lastName].filter(Boolean).join(" ") || "Customer"
                return (
                  <button className="admin-list-row" key={booking.id} onClick={() => void openBookingDetail(booking)}>
                    <span><strong>#{booking.id.slice(0, 8).toUpperCase()}</strong><small>{formatShortDate(booking.date)} · {booking.timeSlot}</small></span>
                    <span>{customer}</span>
                    <span>{booking.business?.name ?? "—"}</span>
                    <span className={`status ${statusLabel(booking.status).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}><i />{statusLabel(booking.status)}</span>
                    <Icon name="chevron" size={15} />
                  </button>
                )
              }) : <div className="admin-empty">No bookings found for this range.</div>}
            </div>
          </DialogShell>
        ) : null}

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
                  <span><i className={item.color} />{item.label}</span>
                  <div><b style={{ width: `${item.percent}%` }} /></div>
                  <strong>{formatNumber(item.count)}</strong>
                </div>
              )) : <div className="admin-empty">No bookings in this range.</div>}
            </div>
          </DialogShell>
        ) : null}

        {dialog === "customers" ? (
          <DialogShell title="Customers" subtitle="Registered customer accounts" onClose={() => setDialog(null)} wide>
            {actionLoading === "customers" ? <div className="admin-state">Loading customers…</div> : null}
            <div className="admin-list">
              {customers.length ? customers.map((customer) => {
                const name = [customer.customer?.firstName, customer.customer?.lastName].filter(Boolean).join(" ") || customer.email
                return (
                  <div className="admin-list-row" key={customer.id}>
                    <span><strong>{name}</strong><small>{customer.email}</small></span>
                    <span>{customer.customer?.phone ?? "No phone"}</span>
                    <span>{formatNumber(customer.customer?.bookingCount)} bookings</span>
                    <span className={`status ${customer.isActive ? "confirmed" : "cancelled"}`}><i />{customer.isActive ? "Active" : "Inactive"}</span>
                  </div>
                )
              }) : <div className="admin-empty">No customers found.</div>}
            </div>
          </DialogShell>
        ) : null}

        {dialog === "create" ? (
          <DialogShell
            title={createRole === "ADMIN" ? "Add admin" : "Add business"}
            subtitle={createRole === "ADMIN" ? "Create an administrator account." : "Create a business owner account for review."}
            onClose={() => setDialog(null)}
          >
            <form className="admin-form" onSubmit={(event) => void submitCreate(event)}>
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
                  <input id="create-password" type="password" value={createForm.password} onChange={(event) => setCreateForm((current) => ({ ...current, password: event.target.value }))} placeholder="At least 8 characters" minLength={8} required />
                </div>
                <div className="admin-field">
                  <label htmlFor="create-phone">Phone <small>optional</small></label>
                  <input id="create-phone" value={createForm.phone} onChange={(event) => setCreateForm((current) => ({ ...current, phone: event.target.value }))} placeholder="+233..." />
                </div>
              </div>
              <button className="primary-button" type="submit" disabled={actionLoading === "create"}>
                {actionLoading === "create" ? "Creating…" : createRole === "ADMIN" ? "Create admin" : "Create business account"}
              </button>
            </form>
          </DialogShell>
        ) : null}

        {dialog === "report" ? (
          <DialogShell title="Export report" subtitle={`Generate a CSV job for the last ${range}`} onClose={() => setDialog(null)}>
            <div className="report-types">
              {(["bookings", "revenue", "businesses", "users"] as AdminReportType[]).map((type) => (
                <button key={type} className={reportType === type ? "selected" : ""} onClick={() => setReportType(type)}>{type}</button>
              ))}
            </div>
            <button className="primary-button" onClick={() => void submitReport()} disabled={actionLoading === "report"}>
              {actionLoading === "report" ? "Generating…" : "Generate report"}
            </button>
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
                    {job.downloadUrl ? <a href={job.downloadUrl}>Download</a> : <button onClick={() => void getAdminReportStatus(job.jobId).then(setReportJob).catch((error) => showActionError(error, "Couldn't check report"))}>Check</button>}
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

        {dialog === "users" ? (
          <DialogShell title="Users" subtitle="All registered accounts" onClose={() => setDialog(null)} wide>
            {featureLoading === "users" ? <div className="admin-state">Loading users…</div> : null}
            <div className="admin-list">
              {users.length ? users.map((user) => (
                <div className="admin-list-row" key={user.id}>
                  <span><strong>{user.customer?.firstName || user.business?.name || user.email}</strong><small>{user.email}</small></span>
                  <span>{user.role}</span>
                  <span className={`status ${user.isActive ? "confirmed" : "cancelled"}`}><i />{user.isActive ? "Active" : "Inactive"}</span>
                  <button onClick={() => void toggleUser(user)} disabled={actionLoading === user.id}>{user.isActive ? "Deactivate" : "Activate"}</button>
                </div>
              )) : <div className="admin-empty">No users found.</div>}
            </div>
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

        {dialog === "reviews" ? (
          <DialogShell title="Reviews" subtitle="Moderate public reviews" onClose={() => setDialog(null)} wide>
            {featureLoading === "reviews" ? <div className="admin-state">Loading reviews…</div> : null}
            <div className="admin-list">
              {reviews.length ? reviews.map((review) => (
                <div className="admin-list-row" key={review.id}>
                  <span><strong>{review.business?.name ?? "Review"}</strong><small>{[review.customer?.firstName, review.customer?.lastName].filter(Boolean).join(" ") || review.customer?.email || "Customer"}</small></span>
                  <span>{review.rating ?? "—"}/5</span>
                  <span className={`status ${review.isHidden ? "cancelled" : "confirmed"}`}><i />{review.isHidden ? "Hidden" : "Visible"}</span>
                  <span className="admin-row-actions">
                    <button onClick={() => void toggleReview(review)} disabled={actionLoading === review.id}>{review.isHidden ? "Unhide" : "Hide"}</button>
                    <button className="reject" onClick={() => void deleteReview(review)} disabled={actionLoading === review.id} aria-label="Delete review"><Icon name="close" size={15} /></button>
                  </span>
                </div>
              )) : <div className="admin-empty">No reviews found.</div>}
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

        {dialog === "audit" ? (
          <DialogShell title="Audit log" subtitle="Administrative and account changes" onClose={() => setDialog(null)} wide>
            {featureLoading === "audit" ? <div className="admin-state">Loading audit log…</div> : null}
            <div className="admin-list">
              {auditLogs.length ? auditLogs.map((entry, index) => (
                <div className="admin-list-row" key={entry.id ?? `${entry.action}-${index}`}>
                  <span><strong>{entry.action.replaceAll("_", " ")}</strong><small>{entry.entityType ?? entry.entity ?? "record"}</small></span>
                  <span>{entry.actorId ?? "System"}</span>
                  <span>{timeAgo(entry.createdAt)}</span>
                </div>
              )) : <div className="admin-empty">No audit entries found.</div>}
            </div>
          </DialogShell>
        ) : null}

        {dialog === "help" ? (
          <DialogShell title="Admin help" subtitle="Quick reference for the Lumina console" onClose={() => setDialog(null)}>
            <div className="admin-detail-grid">
              <div><span>Dashboard</span><strong>Live platform metrics</strong></div>
              <div><span>Notifications</span><strong>Unread admin alerts</strong></div>
              <div><span>Activity</span><strong>Mongo-backed activity ledger</strong></div>
              <div><span>Users</span><strong>Customers, businesses, and admins</strong></div>
              <div><span>Businesses</span><strong>Verification queue and deactivation</strong></div>
              <div><span>Bookings</span><strong>Booking directory and cancellation</strong></div>
              <div><span>Reviews</span><strong>Hide, unhide, and delete reviews</strong></div>
              <div><span>Reports</span><strong>Generate and download CSV reports</strong></div>
              <div><span>Payments</span><strong>Payment status and refunds</strong></div>
              <div><span>Audit log</span><strong>Prisma administrative audit trail</strong></div>
              <div><span>Profile</span><strong>Name, password, and avatar</strong></div>
            </div>
          </DialogShell>
        ) : null}

        {dialog === "logout" ? (
          <DialogShell title="Sign out?" subtitle="You'll need to sign in again to access the admin console." onClose={() => setDialog(null)}>
            <div className="admin-dialog-actions">
              <button className="primary-button" onClick={() => void signOut()}>Sign out</button>
              <button className="secondary-button" onClick={() => setDialog(null)}>Cancel</button>
            </div>
          </DialogShell>
        ) : null}
      </main>
    </div>
  )
}
