import { getAccessToken } from "@/lib/auth";

const rawBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "/api/backend";

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

type ApiErrorBody = {
  code?: string;
  message?: string | string[];
  details?: unknown;
  requestId?: string;
};

type ApiErrorResponse = {
  success: false;
  error?: ApiErrorBody;
};

type ApiSuccessResponse<T> = {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
};

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: unknown;

  constructor(
    message: string,
    options: { status: number; code?: string; details?: unknown }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  const accessToken = getAccessToken();

  const debug = process.env.NODE_ENV === 'development';
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

  if (debug) {
    console.group(`🌐 API Request [${requestId}]`);
    console.log(`${init?.method || 'GET'} ${API_BASE_URL}${path}`);
    console.log('Headers:', {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken.slice(0, 20)}...` } : {}),
      ...(init?.headers ?? {}),
    });
    if (init?.body) {
      try {
        console.log('Body:', JSON.parse(init.body as string));
      } catch {
        console.log('Body:', init.body);
      }
    }
  }

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch (networkError) {
    if (debug) {
      console.error('Network error:', networkError);
      console.groupEnd();
    }
    throw new ApiError(
      "We couldn't reach the Lumina server. Check your connection and try again.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  const text = await response.text();
  let payload: unknown;

  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = undefined;
    }
  }

  if (debug) {
    console.log('Response:', {
      status: response.status,
      statusText: response.statusText,
      ok: response.ok,
      payload,
    });
  }

  if (!response.ok) {
    const body = payload as ApiErrorResponse | undefined;
    const error = body?.error;
    const rawMessage = error?.message;
    const message = Array.isArray(rawMessage)
      ? rawMessage.join(", ")
      : rawMessage;

    if (debug) {
      console.error('API Error:', {
        status: response.status,
        code: error?.code,
        message: message || `Request failed with status ${response.status}.`,
        details: error?.details ?? (Array.isArray(rawMessage) ? rawMessage : undefined),
        rawPayload: body,
      });
      console.groupEnd();
    }

    throw new ApiError(
      message || `Request failed with status ${response.status}.`,
      {
        status: response.status,
        code: error?.code,
        details: error?.details ?? (Array.isArray(rawMessage) ? rawMessage : undefined),
      }
    );
  }

  const success = payload as ApiSuccessResponse<T> | undefined;

  if (debug) {
    console.log('Success response:', success);
    console.groupEnd();
  }

  if (!success || typeof success !== "object" || !("data" in success)) {
    if (debug) {
      console.groupEnd();
    }
    throw new ApiError("Unexpected response from the Lumina server.", {
      status: response.status,
      code: "INVALID_RESPONSE",
    });
  }

  return success.data;
}

export type RegisterCustomerInput = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
};

export type RegisterCustomerResult = {
  userId: string;
  email: string;
  requiresVerification: boolean;
};

export function registerCustomer(input: RegisterCustomerInput) {
  return request<RegisterCustomerResult>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export type UserRole = "CUSTOMER" | "BUSINESS" | "ADMIN";

export type AuthUser = {
  id: string;
  email: string;
  role: UserRole;
  name?: string | null;
  avatarUrl?: string | null;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type LoginResult = {
  user: AuthUser;
  customer?: Record<string, unknown> | null;
  business?: Record<string, unknown> | null;
  accessToken: string;
};

export function login(input: LoginInput) {
  return request<LoginResult>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

// ─── Admin ─────────────────────────────────────────────────────

export type ApiListMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ApiList<T> = {
  data: T[];
  meta: ApiListMeta;
};

export type ApiItem<T> = {
  data: T;
};

function toQuery(params: object): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }

  const query = search.toString();
  return query ? `?${query}` : "";
}

export type AdminDashboardMetrics = {
  bookingsToday: number;
  revenueMTD: number | string;
  activeBusinesses: number;
  pendingVerifications: number;
  totalUsers: number;
};

export function getAdminDashboard() {
  return request<AdminDashboardMetrics>("/admin/dashboard");
}

export type AdminNotification = {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown> | null;
  channel: string;
  status: string;
  readAt?: string | null;
  sentAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminUnreadNotifications = {
  data: AdminNotification[];
  meta: { unreadCount: number };
};

export type AdminNotificationMessage = {
  message: string;
  count?: number;
};

export function listAdminUnreadNotifications() {
  return request<AdminUnreadNotifications>("/admin/notifications/unread");
}

export function markAdminNotificationRead(id: string) {
  return request<AdminNotificationMessage>(
    `/admin/notifications/${encodeURIComponent(id)}/read`,
    { method: "PATCH" },
  );
}

export function markAllAdminNotificationsRead() {
  return request<AdminNotificationMessage>("/admin/notifications/read-all", {
    method: "PATCH",
  });
}

export type AdminActivityLog = {
  id: string;
  actorId: string;
  title: string;
  detail: string;
  status: "success" | "failed";
  source: string;
  createdAt: string;
  updatedAt: string;
};

export type AdminActivityLogList = {
  data: AdminActivityLog[];
  meta: ApiListMeta;
};

export type AdminActivityLogInput = {
  title: string;
  detail: string;
  status: "success" | "failed";
  source?: string;
};

export type AdminActivityLogMessage = { message: string };

export function listAdminActivityLogs(params: { page?: number; limit?: number } = {}) {
  return request<AdminActivityLogList>(`/admin/activity${toQuery(params)}`);
}

export function createAdminActivityLog(input: AdminActivityLogInput) {
  return request<AdminActivityLogMessage>("/admin/activity", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export type AdminServiceSummary = {
  id: string;
  name: string;
  category: string;
  basePrice: number | string;
  durationMinutes: number;
  isActive: boolean;
};

export type AdminUserSummary = {
  id: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  customer: {
    firstName: string;
    lastName: string;
    phone: string | null;
    vehicleCount: number;
    bookingCount: number;
  } | null;
  business: {
    name: string;
    serviceCount: number;
    bookingCount: number;
  } | null;
};

export type AdminUserVehicle = {
  id: string;
  make: string;
  model: string;
  year: number;
  color: string | null;
  licensePlate: string;
  type: string;
  size: string;
  createdAt: string;
};

export type AdminUserBooking = {
  id: string;
  date: string;
  timeSlot: string;
  status: string;
  totalPrice: number | string;
  notes: string | null;
  createdAt: string;
  service: { name: string } | null;
  business: { name: string } | null;
};

export type AdminUserDetail = Omit<AdminUserSummary, "customer" | "business"> & {
  customer:
    | (NonNullable<AdminUserSummary["customer"]> & {
        vehicles: AdminUserVehicle[];
        recentBookings: AdminUserBooking[];
        reviewCount: number;
        favoriteCount: number;
      })
    | null;
  business:
    | (NonNullable<AdminUserSummary["business"]> & {
        services: AdminServiceSummary[];
        reviewCount: number;
      })
    | null;
};

export type AdminUserListQuery = {
  role?: UserRole;
  q?: string;
  page?: number;
  limit?: number;
  sortBy?: "createdAt" | "email" | "lastLoginAt";
  sortOrder?: "asc" | "desc";
};

export type AdminUserStatusResult = {
  id: string;
  isActive: boolean;
  message: string;
  sessionsRevoked?: boolean;
  bookingsCancelled?: number;
};

export function listAdminUsers(query: AdminUserListQuery = {}) {
  return request<ApiList<AdminUserSummary>>(`/admin/users${toQuery(query)}`);
}

export function getAdminUser(id: string) {
  return request<ApiItem<AdminUserDetail>>(`/admin/users/${id}`);
}

export function activateAdminUser(id: string) {
  return request<ApiItem<AdminUserStatusResult>>(`/admin/users/${id}/activate`, {
    method: "PUT",
  });
}

export function deactivateAdminUser(id: string, reason?: string) {
  return request<ApiItem<AdminUserStatusResult>>(`/admin/users/${id}/deactivate`, {
    method: "PUT",
    body: JSON.stringify({ reason }),
  });
}

export function createAdminUser(data: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
}) {
  return request<ApiItem<AdminUserDetail>>(`/admin/users`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateAdminUser(
  id: string,
  data: { firstName?: string; lastName?: string; phone?: string; role?: UserRole; isActive?: boolean }
) {
  return request<ApiItem<AdminUserDetail>>(`/admin/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export type VerificationStatus = "PENDING" | "APPROVED" | "REJECTED";

export type AdminBusinessSummary = {
  id: string;
  ownerId: string;
  name: string;
  description: string | null;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  phone: string;
  email: string;
  logo: string | null;
  coverImage: string | null;
  latitude: number;
  longitude: number;
  operatingHours: unknown | null;
  rating: number;
  reviewCount: number;
  isVerified: boolean;
  isActive: boolean;
  verificationStatus: VerificationStatus;
  verifiedAt: string | null;
  verifiedBy: string | null;
  rejectionReason: string | null;
  timezone: string;
  createdAt: string;
  updatedAt: string;
  owner: { id: string; email: string };
  _count: { services: number; bookings: number };
};

export type AdminBusinessDetail = Omit<AdminBusinessSummary, "_count"> & {
  services: AdminServiceSummary[];
  totalRevenue: number | string;
  _count: { bookings: number; reviews: number };
};

export type AdminBusinessListQuery = {
  status?: VerificationStatus;
  isActive?: boolean;
  q?: string;
  page?: number;
  limit?: number;
};

export type AdminVerifyBusinessInput = {
  action: "APPROVE" | "REJECT";
  reason?: string;
};

export function listAdminBusinesses(query: AdminBusinessListQuery = {}) {
  return request<ApiList<AdminBusinessSummary>>(
    `/admin/businesses${toQuery(query)}`
  );
}

export function getAdminBusiness(id: string) {
  return request<ApiItem<AdminBusinessDetail>>(`/admin/businesses/${id}`);
}

export function verifyAdminBusiness(
  id: string,
  input: AdminVerifyBusinessInput
) {
  return request<ApiItem<{ id: string; verificationStatus: VerificationStatus }>>(
    `/admin/businesses/${id}/verify`,
    {
      method: "PUT",
      body: JSON.stringify(input),
    }
  );
}

export function deactivateAdminBusiness(id: string, reason?: string) {
  return request<ApiItem<{ id: string; isActive: boolean; message: string }>>(
    `/admin/businesses/${id}/deactivate`,
    {
      method: "PUT",
      body: JSON.stringify({ reason }),
    }
  );
}

export type BookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "REFUNDED";

export type PaymentStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | "REFUNDED"
  | "PARTIAL_REFUNDED";

export type AdminBookingSummary = {
  id: string;
  customerId: string;
  businessId: string;
  serviceId: string;
  vehicleId: string;
  timeSlotId: string;
  date: string;
  timeSlot: string;
  status: BookingStatus;
  totalPrice: number | string;
  notes: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  customer: { firstName: string; lastName: string; phone: string | null };
  business: { name: string; city: string };
  service: { name: string; basePrice: number | string };
  vehicle: { make: string; model: string; licensePlate: string };
  payment: { status: PaymentStatus; amount: number | string } | null;
};

export type AdminBookingDetail = Omit<
  AdminBookingSummary,
  "customer" | "business" | "service" | "vehicle" | "payment"
> & {
  customer: AdminBookingSummary["customer"] & {
    id: string;
    userId: string;
    user: { email: string };
  };
  business: AdminBookingSummary["business"] & { owner: { email: string } };
  service: AdminServiceSummary;
  vehicle: AdminBookingSummary["vehicle"] & {
    year: number;
    color: string | null;
    type: string;
    size: string;
  };
  payment: {
    id: string;
    bookingId: string;
    amount: number | string;
    currency: string;
    status: PaymentStatus;
    method: string | null;
    transactionId: string | null;
    createdAt: string;
    updatedAt: string;
  } | null;
  review: {
    id: string;
    rating: number;
    comment: string | null;
    response: string | null;
    isHidden: boolean;
    hiddenReason: string | null;
    createdAt: string;
  } | null;
};

export type AdminBookingListQuery = {
  date?: string;
  status?: BookingStatus;
  businessId?: string;
  customerId?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
};

export function listAdminBookings(query: AdminBookingListQuery = {}) {
  return request<ApiList<AdminBookingSummary>>(
    `/admin/bookings${toQuery(query)}`
  );
}

export function getAdminBooking(id: string) {
  return request<ApiItem<AdminBookingDetail>>(`/admin/bookings/${id}`);
}

export function cancelAdminBooking(id: string, reason: string) {
  return request<ApiItem<{ id: string; status: BookingStatus; message: string }>>(
    `/admin/bookings/${id}`,
    {
      method: "DELETE",
      body: JSON.stringify({ reason }),
    }
  );
}

export type AdminReviewSummary = {
  id: string;
  bookingId: string;
  rating: number;
  comment: string | null;
  response: string | null;
  isHidden: boolean;
  hiddenReason: string | null;
  createdAt: string;
  customer: {
    firstName: string;
    lastName: string;
    user: { email: string };
  };
  business: { id: string; name: string };
};

export type AdminReviewListQuery = {
  isHidden?: boolean;
  businessId?: string;
  q?: string;
  minRating?: number;
  maxRating?: number;
  page?: number;
  limit?: number;
};

export function listAdminReviews(query: AdminReviewListQuery = {}) {
  return request<ApiList<AdminReviewSummary>>(
    `/admin/reviews${toQuery(query)}`
  );
}

export function hideAdminReview(id: string, reason: string) {
  return request<ApiItem<{ id: string; isHidden: boolean }>>(
    `/admin/reviews/${id}/hide`,
    {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    }
  );
}

export function unhideAdminReview(id: string) {
  return request<ApiItem<{ id: string; isHidden: boolean }>>(
    `/admin/reviews/${id}/unhide`,
    {
      method: "PATCH",
    }
  );
}

export type AdminReportType = "bookings" | "revenue" | "businesses" | "users";
export type AdminReportStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export type AdminReportJob = {
  jobId: string;
  type?: AdminReportType | string;
  status: AdminReportStatus;
  downloadUrl?: string | null;
  expiresAt?: string | null;
  rowcount?: number | null;
  createdAt?: string;
  completedAt?: string | null;
  error?: string | null;
  from?: string;
  to?: string;
  businessId?: string;
};

export type AdminReportQuery = {
  from: string;
  to: string;
  type: AdminReportType;
  businessId?: string;
};

export type AdminReportJobListQuery = {
  status?: AdminReportStatus;
  page?: number;
  limit?: number;
};

export function listAdminReportJobs(query: AdminReportJobListQuery = {}) {
  return request<ApiList<AdminReportJob>>(`/admin/reports/jobs${toQuery(query)}`);
}

export function generateAdminReport(query: AdminReportQuery) {
  return request<ApiItem<AdminReportJob>>(`/admin/reports${toQuery(query)}`);
}

export function getAdminReportStatus(jobId: string) {
  return request<ApiItem<AdminReportJob>>(`/admin/reports/${jobId}`);
}

export type AdminAuditEntry = {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: unknown;
  createdAt: string;
};

export type AdminAuditQuery = {
  entity?: string;
  action?: string;
  actorId?: string;
  from?: string;
  to?: string;
  q?: string;
  page?: number;
  limit?: number;
};

export function listAdminAudit(query: AdminAuditQuery = {}) {
  return request<ApiList<AdminAuditEntry>>(`/admin/audit${toQuery(query)}`);
}

export type AdminProfile = {
  id: string;
  email: string;
  name?: string | null;
  avatarUrl?: string | null;
};

export function getAdminProfile() {
  return request<ApiItem<AdminProfile>>("/admin/profile");
}

export type UpdateAdminProfileInput = {
  name?: string;
  currentPassword?: string;
  newPassword?: string;
};

export function updateAdminProfile(input: UpdateAdminProfileInput) {
  return request<ApiItem<AdminProfile>>("/admin/profile", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function uploadAdminAvatar(avatar: string) {
  return request<ApiItem<{ avatarUrl: string }>>("/admin/profile/avatar", {
    method: "POST",
    body: JSON.stringify({ avatar }),
  });
}

export function deleteAdminAvatar() {
  return request<ApiItem<{ avatarUrl: null }>>("/admin/profile/avatar", {
    method: "DELETE",
  });
}

export type RefundPaymentInput = {
  reason: string;
  amountCents?: number;
};

export function refundPayment(id: string, input: RefundPaymentInput) {
  return request<ApiItem<{ id: string; status: PaymentStatus }>>(
    `/payments/${encodeURIComponent(id)}/refund`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

export function deleteReview(id: string) {
  return request<ApiItem<{ id: string; message: string }>>(
    `/reviews/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    },
  );
}
