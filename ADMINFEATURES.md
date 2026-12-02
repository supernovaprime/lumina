# Lumina Admin Backend Features

This document is the implementation reference for the Lumina administrator APIs. It covers every route exposed by the backend admin module, the supporting DTOs, services, side effects, response shapes, and the frontend work needed to consume each feature.

Base URL in development:

```text
http://localhost:7000/api/v1
```

All admin routes are mounted under:

```text
/api/v1/admin
```

---

## 1. Access model

### Guards

`AdminController` is protected at class level in `backend/src/admin/admin.controller.ts`:

```ts
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
```

This means:

- A missing, expired, or invalid bearer token returns `401 Unauthorized`.
- A valid token for `CUSTOMER` or `BUSINESS` returns `403 Forbidden`.
- Only tokens with `role: 'ADMIN'` can reach these routes.

The authenticated principal comes from `JwtStrategy` and contains `id`, `email`, and `role`. The admin controller reads the actor id with `@CurrentUser('id')`.

### Rate limiting

Global throttling is configured in `backend/src/app.module.ts`:

- Named `global` throttler: `100` requests per `60000ms`.
- Named `auth` throttler: `10` requests per `60000ms`.
- `ThrottlerGuard` is global.

No admin route declares a route-specific `@Throttle()`, so admin endpoints use the global limit. The `auth` throttle is not applied to admin routes.

### Request IDs

`backend/src/main.ts` installs middleware that:

- Accepts a valid incoming `x-request-id` header or generates a UUID.
- Echoes the request id back in the `x-request-id` response header.
- Includes the request id in error bodies.

---

## 2. Response and error envelopes

### Success envelope

`TransformInterceptor` wraps controller return values:

```ts
{ success: true, data: <controllerReturnValue> }
```

Important: many admin services already return `{ data, meta }`. In those cases, the real HTTP response is:

```json
{
  "success": true,
  "data": {
    "data": [],
    "meta": {
      "page": 1,
      "limit": 20,
      "total": 0,
      "totalPages": 0
    }
  }
}
```

The frontend API client unwraps the outer envelope and returns `{ data, meta }`, which is why frontend types such as `ApiList<T>` match the nested service result.

### Error envelope

Errors are normalized by `HttpExceptionFilter`:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [],
    "requestId": "uuid-or-supplied-id"
  }
}
```

Common mappings:

| Condition | HTTP status | Error code |
|---|---:|---|
| Missing/invalid token | 401 | `Unauthorized` |
| Wrong role | 403 | `Forbidden` |
| Validation failure | 400 | `VALIDATION_ERROR` |
| Bad request | 400 | `Bad Request` |
| Not found | 404 | `Not Found` |
| Conflict | 409 | `Conflict` |
| Unexpected Prisma outage | 503 | `DATABASE_UNAVAILABLE` |

### Validation

Global `ValidationPipe` configuration:

```ts
whitelist: true
forbidNonWhitelisted: true
transform: true
enableImplicitConversion: true
```

Unknown properties in DTO-backed request bodies and query strings are rejected.

---

## 3. Route inventory

All paths below are relative to `/api/v1/admin`.

| # | Method | Path | Purpose |
|---:|---|---|---|
| 1 | `GET` | `/dashboard` | Platform metrics summary |
| 2 | `GET` | `/notifications/unread` | Admin unread notifications |
| 3 | `PATCH` | `/notifications/read-all` | Mark all admin notifications read |
| 4 | `PATCH` | `/notifications/:id/read` | Mark one admin notification read |
| 5 | `GET` | `/activity` | Mongo-backed admin activity ledger |
| 6 | `POST` | `/activity` | Create an admin activity log |
| 7 | `GET` | `/users` | Paginated user directory |
| 8 | `GET` | `/users/:id` | User detail |
| 9 | `PUT` | `/users/:id/activate` | Activate a user |
| 10 | `PUT` | `/users/:id/deactivate` | Deactivate a user |
| 11 | `POST` | `/users` | Create a user |
| 12 | `PATCH` | `/users/:id` | Update a user |
| 13 | `GET` | `/profile` | Admin own profile |
| 14 | `PATCH` | `/profile` | Update admin own profile |
| 15 | `POST` | `/profile/avatar` | Upload admin avatar to Cloudinary |
| 17 | `GET` | `/businesses` | Paginated business directory |
| 18 | `GET` | `/businesses/:id` | Business detail |
| 19 | `PUT` | `/businesses/:id/verify` | Approve or reject verification |
| 20 | `PUT` | `/businesses/:id/deactivate` | Deactivate a business |
| 21 | `GET` | `/bookings` | Paginated booking directory |
| 22 | `GET` | `/bookings/:id` | Booking detail |
| 23 | `DELETE` | `/bookings/:id` | Cancel a booking as admin |
| 24 | `GET` | `/reviews` | Paginated review moderation list |
| 25 | `PATCH` | `/reviews/:id/hide` | Hide a review |
| 26 | `PATCH` | `/reviews/:id/unhide` | Unhide a review |
| 27 | `GET` | `/reports` | Generate a report synchronously |
| 28 | `GET` | `/reports/jobs` | List report jobs |
| 29 | `GET` | `/reports/:jobId` | Get report job status/download URL |
| 30 | `GET` | `/audit` | Paginated Prisma audit log |
| 31 | `GET` | `/settings` | Current admin user-level preferences |
| 32 | `PATCH` | `/settings` | Update admin user-level preferences |

### Shared admin-only routes outside `AdminController`

| Method | Path | Controller | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/payments/:id/refund` | `PaymentController` | Refund a payment |
| `DELETE` | `/api/v1/reviews/:id` | `ReviewController` | Permanently delete a review |

---

## 4. Detailed route reference

## 4.1 Dashboard

### `GET /dashboard`

**Service:** `AdminService.getDashboardMetrics()`

Returns cached platform metrics using one raw SQL query with five scalar subqueries.

**Response data:**

```ts
{
  bookingsToday: number;
  revenueMTD: number | string;
  activeBusinesses: number;
  pendingVerifications: number;
  totalUsers: number;
}
```

**Metric definitions:**

- `bookingsToday`: bookings created today.
- `revenueMTD`: sum of `COMPLETED` payment amounts from the start of the month through the end of the current day.
- `activeBusinesses`: businesses where `isActive = true`.
- `pendingVerifications`: businesses with `verificationStatus = 'PENDING'`.
- `totalUsers`: users with `isActive = true`.

**Caching:** Redis/in-memory key from `CacheService.dashboardKey()`, TTL 60 seconds.

**Frontend:** already wired in `AdminOverview` through `getAdminDashboard()`.

### `GET /settings`

**Service:** `AdminService.getAdminSettings(adminId)`

Returns the authenticated admin's user-level preferences from `User.settings`, merged with defaults.

### `PATCH /settings`

**Service:** `AdminService.updateAdminSettings(adminId, dto)`

Partially updates the authenticated admin's preferences and records an `ADMIN_SETTINGS_UPDATED` audit entry.

**Response data:**

```ts
{
  appearance: { theme: "system" | "light" | "dark"; density: "comfortable" | "compact" };
  dashboard: { defaultRange: "7 days" | "30 days" | "90 days"; pageSize: number };
  localization: {
    timezone: string;
    dateFormat: "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";
    currency: "GHC" | "USD";
  };
  notifications: { email: boolean; sms: boolean; inApp: boolean };
  privacy: { showProfileToCustomers: boolean; showProfileToBusinesses: boolean };
}
```

**Frontend:** used by the Profile → Settings tab.

---

## 4.2 Notifications

### `GET /notifications/unread`

**Service:** `AdminService.listUnreadNotifications(adminId)`

Reads unread notifications from MongoDB collection `notifications` for the authenticated admin.

**Response data:**

```ts
{
  data: AdminNotification[];
  meta: { unreadCount: number };
}
```

**Notes:**

- Mongo-only.
- Returns an empty list when Mongo is unavailable.
- Default Mongo read limit is 50.

**Frontend:** already wired in `AdminShell` through `listAdminUnreadNotifications()`.

---

### `PATCH /notifications/read-all`

**Service:** `AdminService.markAllNotificationsRead(adminId)`

**Behavior:**

1. Updates all non-`READ` Prisma notifications for the admin to `READ`.
2. Calls Mongo `markAllNotificationsRead`.
3. Returns a message and count from the Mongo modified count.

**Response data:**

```ts
{ message: string; count?: number }
```

**Frontend:** already wired in `AdminShell` through `markAllAdminNotificationsRead()`.

---

### `PATCH /notifications/:id/read`

**Path param:** `id` — notification UUID.

**Service:** `AdminService.markNotificationRead(adminId, id)`

**Behavior:**

1. Attempts Mongo status update first.
2. Checks Prisma notification existence and ownership.
3. Updates Prisma notification to `status: 'READ'`.
4. Updates Mongo status and `readAt`.

**Errors:**

- `404 Not Found` — notification does not exist.
- `404 Not Found` — notification belongs to another admin.

**Frontend:** already wired in `AdminShell` through `markAdminNotificationRead(id)`.

---

## 4.3 Activity ledger

### `GET /activity`

**Query params:** raw `page` and `limit` strings; no DTO validation.

**Service:** `AdminService.listActivityLogs(page, limit)`

**Behavior:**

- Reads from Mongo collection `activity_logs`.
- Clamps `page >= 1`.
- Clamps `limit` to `1..100`.

**Response data:**

```ts
{
  data: AdminActivityLog[];
  meta: ApiListMeta;
}
```

**Frontend:** list view wired in `AdminListPage kind="activity"`. Manual activity creation is not yet wired in the frontend.

---

### `POST /activity`

**Body DTO (not enforced at controller):** `CreateActivityLogDto`

```ts
{
  title: string;       // required, max 160
  detail: string;      // required, max 500
  status: 'success' | 'failed';
  source?: string;     // max 80, default 'dashboard'
}
```

**Service:** `AdminService.createActivityLog(adminId, body)`

**Behavior:**

- Writes only to Mongo `activity_logs`.
- Defaults `source` to `'dashboard'`.
- Mongo failures are swallowed; response still reports success.

**Frontend:** not yet wired.

---

## 4.4 Users

### `GET /users`

**DTO:** `ListUsersDto`

| Field | Type | Validation |
|---|---|---|
| `role` | `CUSTOMER \| BUSINESS \| ADMIN` | optional |
| `q` | string | optional |
| `page` | number | optional, int, min 1, default 1 |
| `limit` | number | optional, int, min 1, max 100, default 20 |
| `sortBy` | `createdAt \| email \| lastLoginAt` | optional, default `createdAt` |
| `sortOrder` | `asc \| desc` | optional, default `desc` |

**Service:** `AdminService.listUsers(query)`

**Search fields:** `email`, `customer.firstName`, `customer.lastName`, `business.name` using case-insensitive contains.

**Includes:**

- Customer vehicle, booking counts.
- Business service, booking counts.
- Role, email verification, active state, last login, created date.

**Caching:** 30 seconds.

**Frontend:** wired in `AdminListPage kind="users"`.

---

### `GET /users/:id`

**Path param:** UUID.

**Service:** `AdminService.getUserDetail(id)`

**Includes:**

- Customer vehicles.
- Ten most recent bookings.
- Customer counts: vehicles, bookings, reviews, favorites.
- Business services.
- Business counts: services, reviews.

**Errors:**

- `404 Not Found` — `"User not found"`

**Caching:** 60 seconds.

**Frontend:** wired in `AdminDetailPage kind="users"`.

---

### `PUT /users/:id/activate`

**Service:** `AdminService.activateUser(id)`

**Behavior:**

- Sets `isActive: true`.
- Invalidates admin user, user, dashboard, auth, business, and search caches.

**Errors:**

- `404 Not Found` — `"User not found"`
- `409 Conflict` — `"User is already active"`

**Known gap:** no audit log and no email are written.

**Frontend:** API client has `activateAdminUser(id)`; UI action not yet wired.

---

### `PUT /users/:id/deactivate`

**DTO:** `DeactivateUserDto`

```ts
{ reason?: string } // max 500
```

**Service:** `AdminService.deactivateUser(id, reason)`

**Transaction:**

1. Sets `isActive: false`.
2. Increments `tokenVersion`.
3. Deletes all refresh tokens.
4. For customers, cancels future `PENDING`/`CONFIRMED` bookings with `cancelledBy: 'ADMIN'`.
5. For businesses, sets the linked business `isActive: false`.
6. Writes Prisma audit entry `USER_DEACTIVATED`.

**Side effects:**

- Sends Mailgun email `"Account Deactivated"` when Mailgun is configured.
- Invalidates relevant caches.

**Errors:**

- `404 Not Found` — `"User not found"`
- `409 Conflict` — `"User is already inactive"`

**Known gap:** audit `actorId` is the target user id, not the acting admin id.

**Frontend:** API client has `deactivateAdminUser(id, reason)`; UI action not yet wired.

---

### `POST /users`

**DTO:** `CreateUserDto`

```ts
{
  email: string;       // valid email
  password: string;    // min 8, max 128, upper+lower+digit
  firstName: string;   // 1..50
  lastName: string;    // 1..50
  phone?: string;      // regex, min 10 digits
  role?: 'CUSTOMER' | 'BUSINESS' | 'ADMIN'; // default CUSTOMER
}
```

**Service:** `AdminService.createUser(body, adminId)`

**Behavior:**

- Hashes password with bcrypt cost 12.
- Creates `User`.
- For `BUSINESS`, creates a placeholder inactive/pending `Business` with blank address fields, coordinates `0`, timezone `Africa/Accra`.
- For `CUSTOMER` and `ADMIN`, creates a `Customer` profile.
- Writes audit action `USER_CREATED`.
- Invalidates user and admin user caches.

**Errors:**

- `409 Conflict` — `"Email already registered"`

**Frontend:** API client has `createAdminUser(data)`; UI action not yet wired.

---

### `PATCH /users/:id`

**DTO:** `UpdateUserDto`

```ts
{
  firstName?: string;  // 1..50
  lastName?: string;   // 1..50
  phone?: string;      // regex
  role?: 'CUSTOMER' | 'BUSINESS' | 'ADMIN';
  isActive?: boolean;
}
```

**Service:** `AdminService.updateUser(id, body, adminId)`

**Behavior:**

- No fields provided returns `"No changes made"` with no audit or cache invalidation.
- Role changes create or delete Customer/Business profiles in a transaction.
- Writes audit action `USER_UPDATED` with changed fields in metadata.

**Errors:**

- `404 Not Found` — `"User not found"`

**Known gap:** deleting a Customer/Business profile can fail when related bookings, reviews, or services exist.

**Frontend:** API client has `updateAdminUser(id, data)`; UI action not yet wired.

---

## 4.5 Admin profile

### `GET /profile`

**Service:** `AdminService.getAdminProfile(adminId)`

**Response data:**

```ts
{ id: string; email: string; name?: string; avatarUrl?: string | null }
```

**Errors:**

- `404 Not Found` — `"Admin not found"`

**Frontend:** not yet wired in settings; settings currently reads the local session instead.

---

### `PATCH /profile`

**DTO:** `UpdateAdminProfileDto`

```ts
{
  name?: string;            // 1..100
  currentPassword?: string; // min 8
  newPassword?: string;     // min 8
}
```

**Service:** `AdminService.updateAdminProfile(adminId, body)`

**Behavior:**

- Password change requires `currentPassword`.
- Wrong current password returns `409`.
- Name updates are split into first/last name for Customer profiles and stored as full name for Business profiles.
- Writes audit action `ADMIN_PROFILE_UPDATED`.

**Errors:**

- `409 Conflict` — `"Current password is required"`
- `409 Conflict` — `"Current password is incorrect"`

**Known gap:** password updates do not increment `tokenVersion` or revoke existing sessions.

**Frontend:** wired in `AdminSettingsPage` through `updateAdminProfile()`.

---

### `POST /profile/avatar`

**Request:** `multipart/form-data` with field `avatar` as an image file.

**Service:** `AdminService.uploadAdminAvatar(adminId, file)`

**Behavior:**

- Accepts JPG, PNG, WEBP, or GIF images up to 5 MB.
- Uploads the image through `CloudinaryService` using the `lumina/admin-avatars` folder.
- Stores the returned Cloudinary secure URL in `User.avatar`.
- Writes audit action `ADMIN_AVATAR_UPLOADED`.

**Configuration:** set `CLOUDINARY_URL`, or `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in the backend environment.

**Frontend:** wired in the Profile → My profile tab through `uploadAdminAvatar(file)`.

---

## 4.6 Businesses

### `GET /businesses`

**DTO:** `ListBusinessesDto`

| Field | Type | Validation |
|---|---|---|
| `status` | `PENDING \| APPROVED \| REJECTED` | optional |
| `isActive` | boolean string | optional, `IsBooleanString` |
| `q` | string | optional |
| `page` | number | optional, int, min 1 |
| `limit` | number | optional, int, min 1, max 100 |

**Service:** `AdminService.listBusinesses(query)`

**Search fields:** `name`, `city`, `owner.email`.

**Includes:** owner id/email, `_count.services`, `_count.bookings`.

**Caching:** 30 seconds.

**Frontend:** wired in `AdminListPage kind="businesses"`.

---

### `GET /businesses/:id`

**Service:** `AdminService.getBusinessDetail(id)`

**Includes:**

- Owner.
- Services.
- Booking and review counts.
- `totalRevenue` from completed payments.

**Errors:**

- `404 Not Found` — `"Business not found"`

**Caching:** 60 seconds.

**Frontend:** wired in `AdminDetailPage kind="businesses"`.

---

### `PUT /businesses/:id/verify`

**DTO:** `VerifyBusinessDto`

```ts
{
  action: 'APPROVE' | 'REJECT';
  reason?: string; // max 500
}
```

**Service:** `AdminService.verifyBusiness(id, body, adminId)`

**Behavior:**

- `APPROVE`: sets `verificationStatus: 'APPROVED'`, `isVerified: true`, `verifiedAt`, `verifiedBy`.
- `REJECT`: sets `verificationStatus: 'REJECTED'`, stores `rejectionReason`.
- Writes audit action `BUSINESS_APPROVED` or `BUSINESS_REJECTED`.
- Invalidates business/detail/dashboard/search caches.
- Sends Mailgun email `"Business Approved"` or `"Business Rejected"`.

**Errors:**

- `404 Not Found` — `"Business not found"`
- `409 Conflict` — `"Business is not pending verification"`

**Frontend:** API client has `verifyAdminBusiness(id, input)`; UI action not yet wired.

---

### `PUT /businesses/:id/deactivate`

**DTO:** `DeactivateBusinessDto`

```ts
{ reason?: string } // max 500
```

**Service:** `AdminService.deactivateBusiness(id, reason, adminId)`

**Behavior:**

- Sets `isActive: false`.
- Writes audit action `BUSINESS_DEACTIVATED`.
- Invalidates business/detail/dashboard/search caches.

**Known gap:** no email is sent, despite documentation elsewhere describing one.

**Frontend:** API client has `deactivateAdminBusiness(id, reason)`; UI action not yet wired.

---

## 4.7 Bookings

### `GET /bookings`

**DTO:** `ListBookingsDto`

| Field | Type | Notes |
|---|---|---|
| `date` | string | exact `Booking.date = new Date(date)` |
| `status` | booking status enum | `PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `REFUNDED` |
| `businessId` | string | exact |
| `customerId` | string | exact |
| `from` | string | filters `createdAt >= from` |
| `to` | string | filters `createdAt <= to` |
| `page` | number | int, min 1 |
| `limit` | number | int, min 1, max 100 |

**Service:** `AdminBookingService.listBookings(query)`

**Includes:** customer, business, service, vehicle, payment summary.

**Frontend:** wired in `AdminListPage kind="bookings"`.

---

### `GET /bookings/:id`

**Service:** `AdminBookingService.getBookingDetail(id)`

**Includes:** customer plus email, business plus owner email, service, vehicle, payment, review.

**Errors:**

- `404 Not Found` — `"Booking not found"`

**Frontend:** wired in `AdminDetailPage kind="bookings"`.

---

### `DELETE /bookings/:id`

**DTO:** `CancelBookingDto`

```ts
{ reason: string } // required, max 500
```

**Service:** `AdminBookingService.cancelBooking(id, reason, adminId)`

**Transaction:**

1. Sets booking `status: 'CANCELLED'`, `cancelledAt`, `cancelledBy: adminId`, `cancelReason`.
2. Decrements `TimeSlot.currentBookings`.
3. If payment is `COMPLETED`, sets payment status to `REFUNDED`.
4. Writes audit action `BOOKING_CANCELLED_ADMIN`.

**Side effects:** invalidates `slots:<businessId>:*` cache.

**Known gaps:**

- No guard against repeated cancellation; repeated calls decrement the slot count again.
- Marking payment `REFUNDED` does not call Stripe or create a `Refund` record.
- No email/notification is sent despite `EmailService` injection.

**Frontend:** API client has `cancelAdminBooking(id, reason)`; UI action not yet wired.

---

## 4.8 Reviews

### `GET /reviews`

**DTO:** `ListReviewsDto`

| Field | Type | Notes |
|---|---|---|
| `isHidden` | boolean string | optional |
| `businessId` | string | optional |
| `q` | string | optional, searches comment, customer name/email, business name |
| `minRating` | number | optional, int 1..5 |
| `maxRating` | number | optional, int 1..5 |
| `page` | number | optional, int, min 1 |
| `limit` | number | optional, int, min 1, max 100 |

**Service:** `AdminReviewService.listReviews(query)`

**Frontend:** wired in `AdminListPage kind="reviews"`.

---

### `PATCH /reviews/:id/hide`

**DTO:** `HideReviewDto`

```ts
{ reason: string } // required, max 500
```

**Service:** `AdminReviewService.hideReview(id, reason, adminId)`

**Behavior:**

- Sets `isHidden: true`, `hiddenReason`.
- Recomputes business rating and review count excluding hidden reviews.
- Writes Prisma audit action `REVIEW_HIDDEN`.

**Frontend:** API client has `hideAdminReview(id, reason)`; UI action not yet wired.

---

### `PATCH /reviews/:id/unhide`

**Service:** `AdminReviewService.unhideReview(id, adminId)`

**Behavior:**

- Sets `isHidden: false`, `hiddenReason: null`.
- Recomputes business rating and review count.
- Writes Prisma audit action `REVIEW_UNHIDDEN`.

**Frontend:** API client has `unhideAdminReview(id)`; UI action not yet wired.

---

## 4.9 Reports

### `GET /reports`

**DTO:** `GenerateReportDto`

```ts
{
  from: string;              // required date string
  to: string;                // required date string
  type: 'bookings' | 'revenue' | 'businesses' | 'users';
  businessId?: string;       // UUID
}
```

**Service:** `AdminReportService.generateReport(query, adminId)`

**Behavior:**

- Rejects ranges longer than 90 days with `400`.
- Rejects ranges where `to < from` with `400`.
- Creates a `ReportJob` with `status: 'PROCESSING'`.
- Queries data, generates CSV, uploads to R2 using key:
  `reports/<jobId>-<type>-<from>-<to>.csv`
- Updates the job to `COMPLETED` with `fileUrl`, `rowcount`, and `completedAt`.
- Returns a signed `downloadUrl`.

**Response data:** `AdminReportJob` via `toReportJob()`.

**Important:** despite being a `GET`, this route performs a write and synchronous report generation. There is no worker/queue for reports.

**Known gaps:**

- Errors inside the generation try block update the job to `FAILED` but return HTTP `200` with `{ status: 'FAILED', error }`.
- Date strings are not format-validated; invalid strings can reach Prisma as `Invalid Date`.

**Frontend:** API client has `generateAdminReport(query)`; UI action not yet wired.

---

### `GET /reports/jobs`

**DTO:** `ListReportJobsDto`

| Field | Type | Validation |
|---|---|---|
| `status` | `PENDING \| PROCESSING \| COMPLETED \| FAILED` | optional |
| `page` | number | optional, int, min 1 |
| `limit` | number | optional, int, min 1, max 100, default 50 |

**Service:** `AdminReportService.listReportJobs(query)`

**Behavior:**

- Checks Prisma connectivity first.
- Orders by `createdAt desc`.
- Returns normalized `AdminReportJob` objects.

**Errors:**

- `503 DATABASE_UNAVAILABLE` when Prisma is offline.

**Frontend:** wired in `AdminListPage kind="reports"` through `listAdminReportJobs()`.

---

### `GET /reports/:jobId`

**Path param:** `jobId` — UUID.

**Service:** `AdminReportService.getReportStatus(jobId)`

**Response data:** `AdminReportJob`.

**Notes:**

- `expiresAt` is recomputed as now + 1 hour on every read rather than stored from signing time.
- Check Prisma connectivity first.

**Errors:**

- `404 Not Found` — `"Report job not found"`
- `503 DATABASE_UNAVAILABLE` when Prisma is offline.

**Frontend:** API client has `getAdminReportStatus(jobId)`; polling UI not yet wired.

---

### Report CSV columns

| Type | Columns |
|---|---|
| `bookings` | ID, Date, Customer, Business, Service, Vehicle, Status, Total Price |
| `revenue` | Payment ID, Date, Customer, Business, Service, Amount, Currency, Method, Status |
| `businesses` | ID, Name, City, State, Verified, Rating, Review Count, Booking Count, Service Count, Created At |
| `users` | ID, Email, Role, Name, Active, Email Verified, Last Login, Joined |

---

## 4.10 Audit log

### `GET /audit`

**DTO:** `AuditLogDto`

| Field | Type | Notes |
|---|---|---|
| `entity` | string | maps to `entityType` |
| `action` | string | exact |
| `actorId` | string | exact |
| `from` | string | `createdAt >= from` |
| `to` | string | `createdAt <= to` |
| `page` | number | optional, int, min 1 |
| `limit` | number | optional, int, min 1, max 100 |

**Service:** `AdminReportService.getAuditLog(query)`

**Behavior:**

- Defaults `page=1`, `limit=50`.
- Reads Prisma `auditLog`.
- No explicit DB connectivity check.

**Frontend:** wired in `AdminListPage kind="audit"`.

---

## 5. Shared admin-only routes

### `POST /api/v1/payments/:id/refund`

**DTO:** refund DTO from the payment module.

**Guard:** `JwtAuthGuard`, `RolesGuard`, `@Roles('ADMIN')`.

**Service:** `PaymentService.refund(id, dto, user.userId)`.

**Important defect:** `JwtStrategy` returns `id`, not `userId`, so the actor id is currently `undefined`.

**Default status:** `201 Created` because no `@HttpCode()` override is set.

**Frontend:** not wired.

---

### `DELETE /api/v1/reviews/:id`

**Guard:** `JwtAuthGuard`, `RolesGuard`, `@Roles('ADMIN')`.

**Service:** `ReviewService.delete(id)`.

**Status:** explicitly `@HttpCode(200)`.

**Frontend:** not wired.

---

## 6. Supporting infrastructure

### Cache

`CacheService` uses Redis with a short-lived local in-memory layer:

- Local memory TTL capped at 5 seconds.
- Local memory max 200 entries.

Admin cache TTLs:

| Feature | TTL |
|---|---:|
| Dashboard metrics | 60s |
| User list | 30s |
| User detail | 60s |
| Business list | 30s |
| Business detail | 60s |

### MongoDB

`MongoModule` is global. Collections used by admin features:

- `notifications`
- `audit_logs`
- `activity_logs`

Admin notification and activity endpoints degrade gracefully when Mongo is unavailable.

### Email

`EmailService` uses Mailgun. If no API key is configured, sending is skipped and logged. Admin flows that send email:

- Deactivate user.
- Verify/approve business.
- Reject business.

### R2 storage

`R2Service` requires:

- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- optional bucket, default `carwash-assets`

Currently used only for report CSV uploads, not avatar uploads.

### Audit

`AuditService.write()` writes Prisma `auditLog` and optionally mirrors to Mongo `audit_logs`. Some admin flows write directly with `tx.auditLog.create`, which bypasses the Mongo mirror.

---

## 7. DTO validation reference

| DTO | Fields |
|---|---|
| `ListUsersDto` | `role?`, `q?`, `page?`, `limit?`, `sortBy?`, `sortOrder?` |
| `DeactivateUserDto` | `reason?` |
| `CreateUserDto` | `email`, `password`, `firstName`, `lastName`, `phone?`, `role?` |
| `UpdateUserDto` | `firstName?`, `lastName?`, `phone?`, `role?`, `isActive?` |
| `UpdateAdminProfileDto` | `name?`, `currentPassword?`, `newPassword?` |
| `ListBusinessesDto` | `status?`, `isActive?`, `q?`, `page?`, `limit?` |
| `VerifyBusinessDto` | `action`, `reason?` |
| `DeactivateBusinessDto` | `reason?` |
| `ListBookingsDto` | `date?`, `status?`, `businessId?`, `customerId?`, `from?`, `to?`, `page?`, `limit?` |
| `CancelBookingDto` | `reason` |
| `ListReviewsDto` | `isHidden?`, `businessId?`, `q?`, `minRating?`, `maxRating?`, `page?`, `limit?` |
| `HideReviewDto` | `reason` |
| `GenerateReportDto` | `from`, `to`, `type`, `businessId?` |
| `ListReportJobsDto` | `status?`, `page?`, `limit?` |
| `AuditLogDto` | `entity?`, `action?`, `actorId?`, `from?`, `to?`, `page?`, `limit?` |
| `CreateActivityLogDto` | `title`, `detail`, `status`, `source?` |

---

## 8. Known backend gaps to handle carefully in the frontend

1. Services return `{ data, meta }`, so the actual HTTP response is double-wrapped by `TransformInterceptor`.
2. `GET /reports` is a write operation implemented as `GET`; the frontend should clearly label it as “Generate report”.
3. Report generation failures inside the try block return HTTP `200` with `status: 'FAILED'`.
4. Report date strings are not format-validated; the frontend should send ISO `YYYY-MM-DD` values.
5. Avatar upload expects a raw `avatar` string, not `FormData`.
6. Marking a payment `REFUNDED` from booking cancellation is only a status change, not a real Stripe refund.
7. Repeated booking cancellation can decrement the same time slot more than once; disable the cancel action once a booking is already cancelled.
8. Activating a user produces no audit entry or email.
9. Password updates do not revoke existing sessions.
10. `GET /activity` and `POST /activity` bypass DTO validation at the controller level; the frontend should validate locally.
11. Several admin writes invalidate caches; UI should refresh lists after mutations.
12. The `payment refund` route uses the wrong actor claim name internally.

---

## 9. Frontend implementation map

### Already implemented

| Backend capability | Frontend location |
|---|---|
| Dashboard metrics | `frontend/components/dashboard/AdminOverview.tsx` |
| Unread notifications | `frontend/components/dashboard/AdminShell.tsx` |
| Mark one/all notifications read | `frontend/components/dashboard/AdminShell.tsx` |
| User list/detail | `AdminListPage`, `AdminDetailPage` |
| Business list/detail | `AdminListPage`, `AdminDetailPage` |
| Booking list/detail | `AdminListPage`, `AdminDetailPage` |
| Review list | `AdminListPage kind="reviews"` |
| Report job list | `AdminListPage kind="reports"` |
| Activity list | `AdminListPage kind="activity"` |
| Audit list | `AdminListPage kind="audit"` |
| Admin profile update | `AdminSettingsPage` |

### Still to implement in the frontend

| Backend capability | Required frontend work |
|---|---|
| `POST /admin/users` | Create-user modal on users page |
| `PATCH /admin/users/:id` | Edit-user modal on user detail page |
| `PUT /admin/users/:id/activate` | Activate button on user detail page |
| `PUT /admin/users/:id/deactivate` | Deactivate button with reason dialog |
| `PUT /admin/businesses/:id/verify` | Approve/reject buttons on business detail |
| `PUT /admin/businesses/:id/deactivate` | Deactivate business button with reason |
| `DELETE /admin/bookings/:id` | Cancel booking button with required reason |
| `PATCH /admin/reviews/:id/hide` | Hide review button with required reason |
| `PATCH /admin/reviews/:id/unhide` | Unhide review button |
| `GET /admin/reports` | Generate-report form and status polling |
| `GET /admin/reports/:jobId` | Poll job and expose download URL |
| `POST /admin/activity` | Manual activity log form |
| `GET /admin/profile` | Hydrate settings from backend profile |
| `POST /admin/profile/avatar` | Cloudinary avatar upload with image picker |
| `POST /payments/:id/refund` | Refund action on booking detail |
| `DELETE /reviews/:id` | Permanent delete action for reviews |

---

## 10. Recommended frontend implementation order

1. Add reusable action dialogs for reason-based mutations: deactivate user, deactivate business, cancel booking, hide review.
2. Wire user create/edit/activate/deactivate actions and refresh the user list/detail after success.
3. Wire business verify/deactivate actions and refresh cached list/detail data.
4. Wire booking cancellation with a guard against double cancellation.
5. Wire review hide/unhide actions and refresh the review list.
6. Build the report generation form with `from`, `to`, `type`, optional `businessId`, and poll `getAdminReportStatus()` until terminal state.
7. Add manual activity creation.
8. Hydrate `AdminSettingsPage` from `GET /profile` and align avatar handling with the backend contract.
9. Add shared admin-only actions for payment refund and permanent review deletion.
