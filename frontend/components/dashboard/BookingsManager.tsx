"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Loader2,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { AdminPageHeading } from "@/components/dashboard/AdminPageHeading";
import { AdminStatCard } from "@/components/dashboard/AdminStatCard";
import { AdminPagination } from "@/components/dashboard/AdminPagination";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/BookingBadges";
import { BookingCancelDialog } from "@/components/dashboard/BookingCancelDialog";
import {
  endOfDayIso,
  getBookingShortId,
  getCustomerInitials,
  getCustomerName,
  getVehicleLabel,
  isCancellableStatus,
  startOfDayIso,
} from "@/components/dashboard/booking-utils";
import {
  formatUserCount,
  formatUserCurrency,
  formatUserDate,
} from "@/components/dashboard/user-utils";
import { buttonClass } from "@/components/ui/button";
import {
  ApiError,
  cancelAdminBooking,
  getAdminBooking,
  listAdminBookings,
  type AdminBookingListQuery,
  type AdminBookingSummary,
  type ApiListMeta,
  type BookingStatus,
} from "@/lib/api";
import {
  getCachedBookingDetail,
  getCachedBookingList,
  invalidateAdminBookingCache,
  setCachedBookingDetail,
  setCachedBookingList,
} from "@/lib/admin-booking-cache";
import { clearSession } from "@/lib/auth";
import { cn } from "@/lib/utils";

type LoadState = "loading" | "ready" | "error";

const PAGE_SIZE = 10;

const statusFilters: Array<{
  value: BookingStatus | "";
  label: string;
  icon: typeof CalendarDays;
}> = [
  { value: "", label: "All", icon: CalendarDays },
  { value: "PENDING", label: "Pending", icon: Clock3 },
  { value: "CONFIRMED", label: "Confirmed", icon: CheckCircle2 },
  { value: "IN_PROGRESS", label: "In progress", icon: Loader2 },
  { value: "COMPLETED", label: "Completed", icon: CheckCircle2 },
  { value: "CANCELLED", label: "Cancelled", icon: XCircle },
  { value: "REFUNDED", label: "Refunded", icon: RotateCcw },
];

const emptyMeta: ApiListMeta = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 0,
};

export function BookingsManager() {
  const router = useRouter();
  const requestRef = useRef(0);
  const prefetchedBookingsRef = useRef(new Set<string>());
  const [date, setDate] = useState("");
  const [status, setStatus] = useState<BookingStatus | "">("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [businessId, setBusinessId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [showIds, setShowIds] = useState(false);
  const [page, setPage] = useState(1);
  const [bookings, setBookings] = useState<AdminBookingSummary[]>([]);
  const [meta, setMeta] = useState<ApiListMeta>(emptyMeta);
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [cancelTarget, setCancelTarget] =
    useState<AdminBookingSummary | null>(null);
  const [cancelPending, setCancelPending] = useState(false);

  const handleAuthFailure = useCallback(
    (err: unknown) => {
      if (
        !(err instanceof ApiError) ||
        (err.status !== 401 && err.status !== 403)
      ) {
        return false;
      }

      clearSession();
      toast.error(
        err.status === 401 ? "Session expired" : "Admin access required",
        {
          description:
            err.status === 401
              ? "Please sign in again to manage bookings."
              : "Your account no longer has admin access.",
        }
      );
      router.replace("/login");
      return true;
    },
    [router]
  );

  const load = useCallback(
    async (force = false) => {
      const requestId = requestRef.current + 1;
      requestRef.current = requestId;

      const query: AdminBookingListQuery = {
        date: date || undefined,
        status: status || undefined,
        businessId: businessId.trim() || undefined,
        customerId: customerId.trim() || undefined,
        from: startOfDayIso(from),
        to: endOfDayIso(to),
        page,
        limit: PAGE_SIZE,
      };

      const cached = force ? null : getCachedBookingList(query);

      if (cached) {
        setBookings(cached.data);
        setMeta(cached.meta);
        setUpdatedAt(new Date(cached.cachedAt));
        setError("");
        setState(cached.fresh ? "ready" : "loading");

        if (cached.fresh) return;
      } else {
        setState("loading");
        setError("");
      }

      try {
        const result = await listAdminBookings(query);
        if (requestRef.current !== requestId) return;

        const nextMeta = result.meta ?? emptyMeta;
        setBookings(result.data);
        setMeta(nextMeta);
        setUpdatedAt(new Date());
        setState("ready");
        setCachedBookingList(query, result.data, nextMeta);
      } catch (err) {
        if (requestRef.current !== requestId) return;
        if (handleAuthFailure(err)) return;

        setError(
          err instanceof ApiError
            ? err.message
            : "We couldn't load the booking ledger."
        );
        setState("error");
      }
    },
    [businessId, customerId, date, from, handleAuthFailure, page, status, to]
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (state !== "ready") return;
    if (meta.totalPages === 0 && page !== 1) {
      setPage(1);
    } else if (meta.totalPages > 0 && page > meta.totalPages) {
      setPage(meta.totalPages);
    }
  }, [meta.totalPages, page, state]);

  const pendingPaymentsOnPage = useMemo(
    () =>
      bookings.filter(
        (booking) =>
          booking.payment?.status === "PENDING" ||
          booking.payment?.status === "PROCESSING"
      ).length,
    [bookings]
  );

  const cancelledOnPage = useMemo(
    () =>
      bookings.filter(
        (booking) =>
          booking.status === "CANCELLED" || booking.status === "REFUNDED"
      ).length,
    [bookings]
  );
  const completedOnPage = useMemo(
    () =>
      bookings.filter((booking) => booking.status === "COMPLETED").length,
    [bookings]
  );

  const hasFilters = Boolean(
    date || status || from || to || businessId || customerId
  );
  const showSkeleton = state === "loading" && bookings.length === 0;
  const isUpdating = state === "loading" && bookings.length > 0;
  const start = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const end = Math.min(meta.page * meta.limit, meta.total);

  function clearFilters() {
    setDate("");
    setStatus("");
    setFrom("");
    setTo("");
    setBusinessId("");
    setCustomerId("");
    setPage(1);
  }

  function prefetchBooking(id: string) {
    if (
      prefetchedBookingsRef.current.has(id) ||
      getCachedBookingDetail(id)?.fresh
    ) {
      return;
    }

    prefetchedBookingsRef.current.add(id);
    void getAdminBooking(id)
      .then((result) => {
        setCachedBookingDetail(id, result.data);
      })
      .catch(() => {
        prefetchedBookingsRef.current.delete(id);
      });
  }

  async function confirmCancel(reason: string) {
    if (!cancelTarget || cancelPending) return;

    setCancelPending(true);

    try {
      const result = await cancelAdminBooking(cancelTarget.id, reason);

      invalidateAdminBookingCache(cancelTarget.id);
      toast.success("Booking cancelled", {
        description: result.data.message,
      });
      setCancelTarget(null);
      await load(true);
    } catch (err) {
      if (handleAuthFailure(err)) return;

      toast.error("Couldn't cancel the booking", {
        description:
          err instanceof ApiError
            ? err.message
            : "Please try again in a moment.",
      });

      if (
        err instanceof ApiError &&
        (err.status === 404 || err.status === 409)
      ) {
        setCancelTarget(null);
        await load(true);
      }
    } finally {
      setCancelPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <AdminPageHeading
        eyebrow="Booking operations"
        title="Booking oversight"
        description="Trace every wash from request to payment, inspect the full lifecycle, and step in with an audited cancellation when a booking cannot proceed."
        actions={
          <button
            type="button"
            onClick={() => void load(true)}
            disabled={state === "loading"}
            className="btn"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn("size-4", state === "loading" && "animate-spin")}
            />
            Refresh ledger
          </button>
        }
      />

      <section className="profile-card" aria-labelledby="bookings-heading">
        <div className="hero-top" aria-hidden="true"></div>
        <div className="hero-content">
          <div className="portrait" aria-label="Bookings">
            <CalendarDays className="size-23" aria-hidden="true" />
          </div>
          <div className="identity">
            <div className="identity-kicker">
              <span className="role-pill">Platform</span>
              <span className="status-pill">Booking operations</span>
            </div>
            <h2 id="bookings-heading" className="identity-name">Booking oversight</h2>
            <p className="contact" style={{ marginTop: "8px", fontSize: "12px", color: "var(--muted-foreground)" }}>
              Trace every wash from request to payment, inspect the full lifecycle, and step in with an audited cancellation when a booking cannot proceed.
            </p>
          </div>
                   
        </div>
        <dl className="meta-row">
          <div className="meta">
            <dt className="meta-label">Matching</dt>
            <dd className="meta-value">
              <CalendarDays className="size-13" aria-hidden="true" />
              {state === "error" && bookings.length === 0 ? "—" : formatUserCount(meta.total)}
            </dd>
          </div>
          <div className="meta">
            <dt className="meta-label">Unsettled</dt>
            <dd className="meta-value">
              <Clock3 className="size-13" aria-hidden="true" style={{ color: "var(--color-amber-600)" }} />
              {showSkeleton ? "—" : formatUserCount(pendingPaymentsOnPage)}
            </dd>
          </div>
          <div className="meta">
            <dt className="meta-label">Cancelled</dt>
            <dd className="meta-value">
              <XCircle className="size-13" aria-hidden="true" style={{ color: "var(--destructive)" }} />
              {showSkeleton ? "—" : formatUserCount(cancelledOnPage)}
            </dd>
          </div>
          <div className="meta">
            <dt className="meta-label">Updated</dt>
            <dd className="meta-value">
              <CalendarDays className="size-13" aria-hidden="true" />
              {updatedAt?.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) || "—"}
            </dd>
          </div>
        </dl>
      </section>

      <div className="section-title">
        <div>
          <h3>Ledger snapshot</h3>
          <p>Booking and payment status across the current page</p>
        </div>
        <span className="range">
          Page {meta.page} of {Math.max(meta.totalPages, 1)}
        </span>
      </div>
      <section className="stats" aria-label="Booking statistics">
        <AdminStatCard
          icon={CalendarDays}
          label="Matching"
          value={state === "error" && bookings.length === 0 ? "—" : formatUserCount(meta.total)}
          foot="Bookings matching the filters"
        />
        <AdminStatCard
          icon={Clock3}
          label="Unsettled"
          value={showSkeleton ? "—" : formatUserCount(pendingPaymentsOnPage)}
          foot="Pending or processing payments"
          tone="amber"
        />
        <AdminStatCard
          icon={CheckCircle2}
          label="Completed"
          value={showSkeleton ? "—" : formatUserCount(completedOnPage)}
          foot="Fulfilled on this page"
          tone="sky"
        />
        <AdminStatCard
          icon={XCircle}
          label="Cancelled"
          value={showSkeleton ? "—" : formatUserCount(cancelledOnPage)}
          foot="Cancelled or refunded here"
          tone="red"
        />
      </section>

      {/* Filters */}
      <section className="panel" aria-label="Booking filters">
        <div className="panel-head">
          <div>
            <h3>Filters</h3>
            <p>Status, date range, partner, and customer filters</p>
          </div>
        </div>
        <div className="p-4 space-y-4" style={{ background: "var(--surface-raised)" }}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div role="group" aria-label="Filter bookings by status" className="flex flex-wrap items-center gap-1.5">
              {statusFilters.map((filter) => {
                const Icon = filter.icon;
                const active = status === filter.value;

                return (
                  <button
                    key={filter.value || "all"}
                    type="button"
                    onClick={() => {
                      setStatus(filter.value);
                      setPage(1);
                    }}
                    aria-pressed={active}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-caption font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 dark:focus-visible:ring-sea-300/60",
                      active
                        ? "border-primary/40 bg-primary/15 text-primary dark:border-sea-300/30 dark:bg-sea-400/15 dark:text-sea-100"
                        : "border-border/60 bg-surface-raised/40 text-muted-foreground hover:border-primary/30 hover:text-foreground dark:border-white/10 dark:bg-white/[0.03] dark:text-sky-300/70 dark:hover:border-sea-300/25 dark:hover:text-paper"
                    )}
                  >
                    <Icon aria-hidden="true" className="size-3.5" />
                    {filter.label}
                  </button>
                );
              })}
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-border/60 bg-surface-raised/40 px-2.5 text-caption font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground dark:border-white/10 dark:bg-white/[0.03] dark:text-sky-300/70 dark:hover:border-sea-300/25 dark:hover:text-paper"
              >
                <X aria-hidden="true" className="size-3.5" />
                Clear filters
              </button>
            )}
          </div>

          <div className="grid gap-2 border-t border-border/50 pt-3 dark:border-white/10 sm:grid-cols-2 xl:grid-cols-[repeat(3,minmax(0,1fr))_auto] xl:items-end">
            <div>
              <label
                htmlFor="booking-date"
                className="mb-1.5 block font-mono text-[0.58rem] font-medium uppercase tracking-[0.12em] text-muted-foreground dark:text-sky-400/60"
              >
                Wash date
              </label>
              <input
                id="booking-date"
                type="date"
                value={date}
                onChange={(event) => {
                  setDate(event.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-2xl border border-border/70 bg-surface-raised/60 px-3 text-caption font-medium text-foreground outline-none transition-[border-color,box-shadow] focus:border-primary/60 focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="booking-from"
                  className="mb-1.5 block font-mono text-[0.58rem] font-medium uppercase tracking-[0.12em] text-muted-foreground dark:text-sky-400/60"
                >
                  Created from
                </label>
                <input
                  id="booking-from"
                  type="date"
                  value={from}
                  max={to || undefined}
                  onChange={(event) => {
                    setFrom(event.target.value);
                    setPage(1);
                  }}
                  className="h-9 w-full rounded-2xl border border-border/70 bg-surface-raised/60 px-3 text-caption font-medium text-foreground outline-none transition-[border-color,box-shadow] focus:border-primary/60 focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15"
                />
              </div>
              <div>
                <label
                  htmlFor="booking-to"
                  className="mb-1.5 block font-mono text-[0.58rem] font-medium uppercase tracking-[0.12em] text-muted-foreground dark:text-sky-400/60"
                >
                  Created to
                </label>
                <input
                  id="booking-to"
                  type="date"
                  value={to}
                  min={from || undefined}
                  onChange={(event) => {
                    setTo(event.target.value);
                    setPage(1);
                  }}
                  className="h-9 w-full rounded-2xl border border-border/70 bg-surface-raised/60 px-3 text-caption font-medium text-foreground outline-none transition-[border-color,box-shadow] focus:border-primary/60 focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowIds((current) => !current)}
                aria-expanded={showIds}
                aria-controls="booking-id-filters"
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-2xl border px-3 text-caption font-medium transition-colors",
                  showIds || businessId || customerId
                    ? "border-primary/35 bg-primary/10 text-primary dark:border-sea-300/30 dark:bg-sea-400/10 dark:text-sea-100"
                    : "border-border/70 bg-surface-raised/60 text-muted-foreground hover:border-primary/30 hover:text-foreground dark:border-white/10 dark:bg-white/[0.04] dark:text-sky-300/70 dark:hover:border-sea-300/25 dark:hover:text-paper"
                )}
              >
                <SlidersHorizontal aria-hidden="true" className="size-3.5" />
                Partner & customer
                <span className="text-label opacity-70">
                  {businessId || customerId ? "· active" : "IDs"}
                </span>
              </button>
            </div>

            <p className="text-label text-muted-foreground dark:text-sky-400/60 sm:col-span-2 xl:col-span-1 xl:pb-1.5">
              Dates use UTC boundaries
            </p>
          </div>

          {showIds && (
            <div
              id="booking-id-filters"
              className="grid gap-2 rounded-2xl border border-border/50 bg-surface-raised/35 p-3 dark:border-white/10 dark:bg-white/[0.025] sm:grid-cols-2"
            >
              <div>
                <label
                  htmlFor="booking-business-id"
                  className="mb-1.5 block font-mono text-[0.58rem] font-medium uppercase tracking-[0.12em] text-muted-foreground dark:text-sky-400/60"
                >
                  Partner ID
                </label>
                <input
                  id="booking-business-id"
                  value={businessId}
                  onChange={(event) => {
                    setBusinessId(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Paste a business UUID"
                  className="h-9 w-full rounded-2xl border border-border/70 bg-surface-raised/60 px-3 font-mono text-[0.7rem] text-foreground outline-none transition-[border-color,box-shadow] placeholder:font-sans placeholder:text-caption placeholder:text-muted-foreground/65 focus:border-primary/60 focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15"
                />
              </div>
              <div>
                <label
                  htmlFor="booking-customer-id"
                  className="mb-1.5 block font-mono text-[0.58rem] font-medium uppercase tracking-[0.12em] text-muted-foreground dark:text-sky-400/60"
                >
                  Customer ID
                </label>
                <input
                  id="booking-customer-id"
                  value={customerId}
                  onChange={(event) => {
                    setCustomerId(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Paste a customer UUID"
                  className="h-9 w-full rounded-2xl border border-border/70 bg-surface-raised/60 px-3 font-mono text-[0.7rem] text-foreground outline-none transition-[border-color,box-shadow] placeholder:font-sans placeholder:text-caption placeholder:text-muted-foreground/65 focus:border-primary/60 focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Error Banner */}
      {state === "error" && bookings.length > 0 && (
        <section className="panel" style={{ borderColor: "var(--color-amber-300)", background: "var(--color-amber-50)" }}>
          <div className="p-4 flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:text-amber-300">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <path d="M12 9v4M12 17h.01" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <div>
              <p className="font-medium text-foreground">Booking ledger unavailable</p>
              <p className="text-caption text-muted-foreground mt-1">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => void load(true)}
              className="btn ml-auto"
              style={{ padding: "8px 12px" }}
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              Try again
            </button>
          </div>
        </section>
      )}

      {/* Bookings Table */}
      <section aria-label="Bookings" aria-busy={state === "loading"} className="panel">
        <div className="panel-head">
          <div className="flex items-center gap-2">
            <h3>Bookings</h3>
            {isUpdating && (
              <Loader2 aria-hidden="true" className="size-3.5 animate-spin text-primary dark:text-sea-300" />
            )}
          </div>
          <p className="text-caption text-muted-foreground dark:text-sky-300/70" aria-live="polite">
            {showSkeleton
              ? "Loading bookings…"
              : state === "error" && bookings.length === 0
              ? "Ledger unavailable"
              : meta.total === 0
              ? "No bookings found"
              : `Showing ${start}–${end} of ${formatUserCount(meta.total)}`}
          </p>
        </div>

        {showSkeleton ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-24 animate-pulse rounded-xl border border-border bg-muted/50 dark:bg-white/[0.055]" />
            ))}
          </div>
        ) : state === "error" && bookings.length === 0 ? (
          <div className="grid min-h-[18rem] place-items-center px-6 py-12 text-center">
            <div className="max-w-sm">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-primary/20 bg-primary/10 text-primary dark:border-sea-300/20 dark:bg-sea-400/10 dark:text-sea-200">
                <CalendarDays aria-hidden="true" className="size-5" />
              </span>
              <h3 className="mt-4 font-display text-title font-semibold text-foreground">Booking ledger unavailable</h3>
              <p className="mt-1.5 text-body-sm text-muted-foreground dark:text-sky-300/70">{error}</p>
              <button type="button" onClick={() => void load(true)} className="btn mt-4" style={{ padding: "8px 12px" }}>
                <RefreshCw aria-hidden="true" className="size-4" />
                Try again
              </button>
            </div>
          </div>
        ) : bookings.length === 0 ? (
          <div className="grid min-h-[18rem] place-items-center px-6 py-12 text-center">
            <div className="max-w-sm">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-primary/20 bg-primary/10 text-primary dark:border-sea-300/20 dark:bg-sea-400/10 dark:text-sea-200">
                <CalendarDays aria-hidden="true" className="size-5" />
              </span>
              <h3 className="mt-4 font-display text-title font-semibold text-foreground">
                {hasFilters ? "No matching bookings" : "No bookings yet"}
              </h3>
              <p className="mt-1.5 text-body-sm text-muted-foreground dark:text-sky-300/70">
                {hasFilters
                  ? "Try a different wash date, status, created range, or clear the partner and customer IDs."
                  : "Bookings will appear here as soon as a customer reserves a wash."}
              </p>
              {hasFilters && (
                <button type="button" onClick={clearFilters} className="btn mt-4" style={{ padding: "8px 12px" }}>
                  Clear filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className={cn(isUpdating && "opacity-65")}>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Booking</th>
                    <th>Status</th>
                    <th>Date & Time</th>
                    <th>Service</th>
                    <th>Vehicle</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Created</th>
                    <th style={{ width: "160px" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((booking) => {
                    return (
                      <tr key={booking.id} onClick={() => router.push(`/admin/bookings/${booking.id}`)} style={{ cursor: "pointer" }} onMouseEnter={() => prefetchBooking(booking.id)}>
                        <td>
                          <div className="flex items-center gap-3">
                            <span className="grid size-10 shrink-0 place-items-center rounded-full border border-primary/20 bg-primary/10 font-mono text-[0.6rem] font-semibold text-primary dark:border-sea-300/20 dark:bg-sea-400/10 dark:text-sea-100">
                              {getCustomerInitials(booking.customer)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-body-sm font-medium text-foreground">{getCustomerName(booking.customer)}</p>
                              <p className="mt-0.5 truncate text-caption text-muted-foreground dark:text-sky-300/70">#{getBookingShortId(booking.id)} · {booking.business.name}</p>
                            </div>
                          </div>
                        </td>
                        <td><BookingStatusBadge status={booking.status} /></td>
                        <td className="text-caption text-muted-foreground dark:text-sky-300/70">
                          <div className="flex items-center gap-1">
                            <CalendarDays className="size-3" aria-hidden="true" />
                            {formatUserDate(booking.date)}
                          </div>
                          <div className="flex items-center gap-1 mt-0.5">
                            <Clock3 className="size-3" aria-hidden="true" />
                            {booking.timeSlot}
                          </div>
                        </td>
                        <td className="text-caption text-muted-foreground dark:text-sky-300/70">{booking.service.name}</td>
                        <td className="text-caption text-muted-foreground dark:text-sky-300/70">{getVehicleLabel(booking.vehicle)} · {booking.vehicle.licensePlate}</td>
                        <td className="text-caption font-medium tabular-nums text-foreground">{formatUserCurrency(booking.totalPrice)}</td>
                        <td>{booking.payment ? <PaymentStatusBadge status={booking.payment.status} /> : <span className="text-label text-muted-foreground dark:text-sky-400/60">No payment</span>}</td>
                        <td className="text-caption text-muted-foreground dark:text-sky-300/70">{formatUserDate(booking.createdAt)}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/admin/bookings/${booking.id}`}
                              onMouseEnter={() => prefetchBooking(booking.id)}
                              className="btn"
                              style={{ padding: "6px 12px", fontSize: "10px", background: "transparent", borderColor: "var(--border)", color: "var(--muted-foreground)" }}
                            >
                              Open
                            </Link>
                            {isCancellableStatus(booking.status) && (
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setCancelTarget(booking);
                                }}
                                title={`Cancel booking #${getBookingShortId(booking.id)}`}
                                className="btn danger"
                                style={{ padding: "6px 12px", fontSize: "10px" }}
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <AdminPagination
              page={page}
              totalPages={meta.totalPages}
              total={meta.total}
              pageSize={PAGE_SIZE}
              loading={state === "loading"}
              itemLabel="bookings"
              onPageChange={setPage}
            />
          </div>
        )}

        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-label text-muted-foreground dark:text-sky-400/60 mt-3">
          <span>Source: <code className="font-mono">GET /api/v1/admin/bookings</code></span>
          <span aria-hidden="true">·</span>
          <span>Filters and pagination are server-backed</span>
        </p>
      </section>

      <BookingCancelDialog
        booking={cancelTarget}
        pending={cancelPending}
        onCancel={() => {
          if (!cancelPending) setCancelTarget(null);
        }}
        onConfirm={(reason) => void confirmCancel(reason)}
      />
    </div>
  );
}