import { request, toQuery, type UserRole } from "@/lib/api"

export type ApiListMeta = {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type ApiList<T> = {
  data: T[]
  meta: ApiListMeta
}

export type AdminDashboardMetrics = {
  bookingsToday: number
  revenueMTD: number
  activeBusinesses: number
  pendingVerifications: number
  totalUsers: number
}

export type AdminProfile = {
  id: string
  email: string
  name: string | null
  avatarUrl: string | null
}

export type AdminNotification = {
  id: string
  type: string
  title: string
  body: string
  channel: string
  status: string
  readAt: string | null
  sentAt: string | null
  createdAt: string
  updatedAt: string
}

export type AdminUnreadNotifications = {
  data: AdminNotification[]
  meta: { unreadCount: number }
}

export type AdminBookingSummary = {
  id: string
  date: string
  timeSlot: string
  status: string
  totalPrice: number
  notes?: string | null
  createdAt: string
  customer?: { firstName?: string | null; lastName?: string | null; phone?: string | null } | null
  business?: { name?: string | null; city?: string | null } | null
  service?: { name?: string | null; basePrice?: number | null } | null
  vehicle?: { make?: string | null; model?: string | null; licensePlate?: string | null } | null
  payment?: { id?: string; status?: string | null; amount?: number | null } | null
}

export type AdminBusinessSummary = {
  id: string
  name: string
  email?: string | null
  phone?: string | null
  city?: string | null
  state?: string | null
  verificationStatus: string
  isVerified?: boolean
  isActive: boolean
  verifiedAt?: string | null
  rejectionReason?: string | null
  createdAt: string
  owner?: { id: string; email: string } | null
  _count?: { services?: number; bookings?: number }
}

export type AdminBusinessDetail = AdminBusinessSummary & {
  ownerId?: string
  address?: string | null
  services?: Array<{ id: string; name: string; basePrice?: number | null; isActive?: boolean }>
  totalRevenue?: number
}

export type AdminBookingDetail = AdminBookingSummary & {
  customer?: AdminBookingSummary["customer"] & { user?: { email?: string | null } | null } | null
  business?: AdminBookingSummary["business"] & { owner?: { email?: string | null } | null } | null
  review?: { rating?: number | null; comment?: string | null } | null
}

export type AdminPaymentStatus =
  | "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | "REFUNDED" | "PARTIAL_REFUNDED"

export type AdminPaymentSummary = {
  id: string
  bookingId: string
  amount: number
  currency: string
  status: AdminPaymentStatus
  method: string | null
  transactionId: string | null
  createdAt: string
  updatedAt: string
  booking: {
    id: string
    date: string
    status: string
    totalPrice: number
    customer: { firstName: string | null; lastName: string | null } | null
    business: { name: string | null } | null
    service: { name: string | null } | null
  }
}

export type AdminRefund = {
  id: string
  amountCents: number
  reason: string
  status: string
  stripeRefundId: string | null
  createdAt: string
}

export type AdminPaymentDetail = AdminPaymentSummary & {
  refunds: AdminRefund[]
}

export type AdminPaymentList = {
  data: AdminPaymentSummary[]
  meta: ApiListMeta
  summary: {
    totalAmount: number
    completedAmount: number
    refundedAmount: number
    completedCount: number
    failedCount: number
    refundedCount: number
    processingCount: number
  }
}

export type AdminUserSummary = {
  id: string
  email: string
  role: UserRole
  isActive: boolean
  emailVerified: string | null
  lastLoginAt: string | null
  createdAt: string
  customer?: {
    firstName?: string | null
    lastName?: string | null
    phone?: string | null
    vehicleCount?: number
    bookingCount?: number
  } | null
  business?: {
    name?: string | null
    serviceCount?: number
    bookingCount?: number
  } | null
}

export type AdminUserDetail = AdminUserSummary & {
  customer?: AdminUserSummary["customer"] & {
    vehicles?: {
      id: string
      make?: string | null
      model?: string | null
      year?: number | null
      color?: string | null
      licensePlate?: string | null
      type?: string | null
      size?: string | null
      createdAt?: string
    }[]
    recentBookings?: {
      id: string
      date?: string | null
      timeSlot?: string | null
      status?: string
      totalPrice?: string | number | null
      notes?: string | null
      createdAt?: string
      service?: { name?: string | null } | null
      business?: { name?: string | null } | null
    }[]
    reviewCount?: number
    favoriteCount?: number
  }
  business?: AdminUserSummary["business"] & {
    services?: {
      id: string
      name?: string | null
      category?: string | null
      basePrice?: string | number | null
      durationMinutes?: number | null
      isActive?: boolean
    }[]
    reviewCount?: number
  }
}

export type AdminUserMutationResult = {
  id: string
  email?: string
  role?: UserRole
  isActive?: boolean
  message: string
  sessionsRevoked?: boolean
  bookingsCancelled?: number
}

export type AdminUserListParams = {
  role?: UserRole
  q?: string
  page?: number
  limit?: number
  sortBy?: "createdAt" | "email" | "lastLoginAt"
  sortOrder?: "asc" | "desc"
}

export type AdminProfileUpdateInput = {
  name?: string
  currentPassword?: string
  newPassword?: string
}

export type AdminUserSettings = {
  appearance: {
    theme: "system" | "light" | "dark"
    density: "comfortable" | "compact"
  }
  dashboard: {
    defaultRange: "7 days" | "30 days" | "90 days"
    pageSize: number
  }
  localization: {
    timezone: string
    dateFormat: "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD"
    currency: "GHC" | "USD"
  }
  notifications: {
    email: boolean
    sms: boolean
    inApp: boolean
  }
  privacy: {
    showProfileToCustomers: boolean
    showProfileToBusinesses: boolean
  }
}

export type AdminReportType = "bookings" | "revenue" | "businesses" | "users"

export type AdminReportJob = {
  jobId: string
  type: string
  status: string
  downloadUrl: string | null
  expiresAt: string | null
  rowcount: number | null
  error: string | null
  createdAt: string
  completedAt: string | null
  from?: string
  to?: string
  businessId?: string
}

export type AdminActivityLog = {
  id?: string
  title: string
  detail: string
  status: "success" | "failed" | "warning" | "info" | string
  source?: string
  createdAt?: string
}

export type AdminActivityFilters = {
  q?: string
  status?: string
  source?: string
  actorId?: string
  from?: string
  to?: string
  page?: number
  limit?: number
}

export type AdminReview = {
  id: string
  rating?: number | null
  comment?: string | null
  isHidden?: boolean
  hiddenReason?: string | null
  createdAt?: string
  customer?: { firstName?: string | null; lastName?: string | null; email?: string | null } | null
  business?: { name?: string | null } | null
}

export type AdminAuditLog = {
  id?: string
  action: string
  entityType?: string | null
  entity?: string | null
  entityId?: string | null
  actorId?: string | null
  metadata?: Record<string, unknown> | null
  createdAt?: string
}

export type AdminAuditFilters = {
  entity?: string
  action?: string
  actorId?: string
  from?: string
  to?: string
  page?: number
  limit?: number
}

export function getAdminDashboard() {
  return request<AdminDashboardMetrics>("/admin/dashboard")
}

export function getAdminProfile() {
  return request<{ data: AdminProfile }>("/admin/profile").then((result) => result.data)
}

export function getAdminSettings() {
  return request<{ data: AdminUserSettings }>("/admin/settings").then((result) => result.data)
}

export function updateAdminSettings(input: AdminUserSettings) {
  return request<{ data: AdminUserSettings }>("/admin/settings", {
    method: "PATCH",
    body: JSON.stringify(input),
  }).then((result) => result.data)
}

export function listAdminUnreadNotifications() {
  return request<AdminUnreadNotifications>("/admin/notifications/unread")
}

export function markAdminNotificationRead(id: string) {
  return request<{ message: string }>(`/admin/notifications/${id}/read`, { method: "PATCH" })
}

export function markAllAdminNotificationsRead() {
  return request<{ message: string; count: number }>("/admin/notifications/read-all", { method: "PATCH" })
}

export function listAdminBookings(params: { date?: string; status?: string; businessId?: string; customerId?: string; from?: string; to?: string; page?: number; limit?: number } = {}) {
  return request<ApiList<AdminBookingSummary>>(`/admin/bookings${toQuery(params)}`)
}

export function listAdminBusinesses(params: { status?: string; isActive?: string; q?: string; page?: number; limit?: number } = {}) {
  return request<ApiList<AdminBusinessSummary>>(`/admin/businesses${toQuery(params)}`)
}

export function getAdminBusinessDetail(id: string) {
  return request<{ data: AdminBusinessDetail }>(`/admin/businesses/${id}`).then((result) => result.data)
}

export function verifyAdminBusiness(id: string, action: "APPROVE" | "REJECT", reason?: string) {
  return request<{ data: { id: string; verificationStatus: string } }>(`/admin/businesses/${id}/verify`, {
    method: "PUT",
    body: JSON.stringify({ action, ...(reason ? { reason } : {}) }),
  }).then((result) => result.data)
}

export function getAdminBookingDetail(id: string) {
  return request<{ data: AdminBookingDetail }>(`/admin/bookings/${id}`).then((result) => result.data)
}

export function listAdminUsers(params: AdminUserListParams = {}) {
  return request<ApiList<AdminUserSummary>>(`/admin/users${toQuery(params)}`)
}

export function listAdminCustomers(params: Omit<AdminUserListParams, "role"> = {}) {
  return listAdminUsers({ ...params, role: "CUSTOMER" })
}

export function getAdminUser(id: string) {
  return request<{ data: AdminUserDetail }>(`/admin/users/${id}`).then((result) => result.data)
}

export function updateAdminProfile(input: AdminProfileUpdateInput) {
  return request<{ data: AdminProfile }>("/admin/profile", {
    method: "PATCH",
    body: JSON.stringify(input),
  }).then((result) => result.data)
}

export function uploadAdminAvatar(file: File) {
  const body = new FormData()
  body.append("avatar", file)
  return request<{ data: { avatarUrl: string } }>("/admin/profile/avatar", {
    method: "POST",
    body,
  }).then((result) => result.data)
}

export function generateAdminReport(params: { from: string; to: string; type: AdminReportType; businessId?: string }) {
  return request<{ data: AdminReportJob }>(`/admin/reports${toQuery(params)}`).then((result) => result.data)
}

export function listAdminReportJobs(params: { status?: string; type?: AdminReportType; page?: number; limit?: number } = {}) {
  return request<ApiList<AdminReportJob>>(`/admin/reports/jobs${toQuery(params)}`)
}

export function getAdminReportStatus(jobId: string) {
  return request<{ data: AdminReportJob }>(`/admin/reports/${jobId}`).then((result) => result.data)
}

export function listAdminActivity(params: AdminActivityFilters = {}) {
  return request<ApiList<AdminActivityLog>>(`/admin/activity${toQuery(params)}`)
}

export function createAdminActivity(input: { title: string; detail: string; status: "success" | "failed" | "warning" | "info"; source?: string }) {
  return request<{ message: string }>("/admin/activity", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function listAdminPayments(params: {
  status?: string
  method?: string
  businessId?: string
  customerId?: string
  q?: string
  from?: string
  to?: string
  page?: number
  limit?: number
} = {}) {
  return request<AdminPaymentList>(`/admin/payments${toQuery(params)}`)
}

export function getAdminPayment(id: string) {
  return request<{ data: AdminPaymentDetail }>(`/admin/payments/${id}`).then((result) => result.data)
}

export function listAdminReviews(params: { q?: string; isHidden?: boolean; minRating?: number; maxRating?: number; page?: number; limit?: number } = {}) {
  return request<ApiList<AdminReview>>(`/admin/reviews${toQuery(params)}`)
}

export function hideAdminReview(id: string, reason: string) {
  return request<{ message: string }>(`/admin/reviews/${id}/hide`, {
    method: "PATCH",
    body: JSON.stringify({ reason }),
  })
}

export function unhideAdminReview(id: string) {
  return request<{ message: string }>(`/admin/reviews/${id}/unhide`, { method: "PATCH" })
}

export function deleteAdminReview(id: string) {
  return request<{ message: string }>(`/reviews/${id}`, { method: "DELETE" })
}

export function getAuditLog(params: AdminAuditFilters = {}) {
  return request<ApiList<AdminAuditLog>>(`/admin/audit${toQuery(params)}`)
}

export function activateAdminUser(id: string) {
  return request<AdminUserMutationResult>(`/admin/users/${id}/activate`, { method: "PUT" })
}

export function deactivateAdminUser(id: string, reason?: string) {
  return request<AdminUserMutationResult>(`/admin/users/${id}/deactivate`, {
    method: "PUT",
    body: JSON.stringify(reason ? { reason } : {}),
  })
}

export function updateAdminUser(id: string, input: { firstName?: string; lastName?: string; phone?: string; role?: UserRole; isActive?: boolean }) {
  return request<AdminUserMutationResult>(`/admin/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  })
}

export function deactivateAdminBusiness(id: string, reason?: string) {
  return request<{ message: string }>(`/admin/businesses/${id}/deactivate`, {
    method: "PUT",
    body: JSON.stringify(reason ? { reason } : {}),
  })
}

export function cancelAdminBooking(id: string, reason: string) {
  return request<{ message: string }>(`/admin/bookings/${id}`, {
    method: "DELETE",
    body: JSON.stringify({ reason }),
  })
}

export function refundAdminPayment(id: string, input: { reason: string; amountCents?: number }) {
  return request<{ data: { refundId: string; status: string; amount: number } }>(`/payments/${id}/refund`, {
    method: "POST",
    body: JSON.stringify(input),
  }).then((result) => result.data)
}

export function createAdminUser(input: {
  email: string
  password: string
  firstName: string
  lastName: string
  phone?: string
  role?: UserRole
}) {
  return request<{ data: { id: string; email: string; role: UserRole; isActive: boolean; createdAt: string; message: string } }>("/admin/users", {
    method: "POST",
    body: JSON.stringify(input),
  }).then((result) => result.data)
}
