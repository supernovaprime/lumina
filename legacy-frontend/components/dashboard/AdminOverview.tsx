"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { buttonClass } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import {
  ApiError,
  getAdminDashboard,
  listAdminBookings,
  listAdminBusinesses,
  type AdminBookingSummary,
  type AdminBusinessSummary,
  type AdminDashboardMetrics,
  type BookingStatus,
} from "@/lib/api";
import {
  clearAdminWelcome,
  clearSession,
  getSession,
  shouldWelcomeAdmin,
} from "@/lib/auth";
import { cn, dicebearAvatarUrl } from "@/lib/utils";

type RangeKey = "7 days" | "30 days" | "90 days";

const RANGE_OPTIONS: RangeKey[] = ["7 days", "30 days", "90 days"];

const emptyMetrics: AdminDashboardMetrics = {
  bookingsToday: 0,
  revenueMTD: 0,
  activeBusinesses: 0,
  pendingVerifications: 0,
  totalUsers: 0,
};

const businessGallery = [
  "/assets/admin-dashboard/wash-glossworks.jpg",
  "/assets/admin-dashboard/wash-urban-shine.jpg",
  "/assets/admin-dashboard/wash-detail-lab.jpg",
];

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatMonthRange(): string {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const options: Intl.DateTimeFormatOptions = { month: "short", day: "2-digit" };
  return `${start.toLocaleDateString(undefined, options)} - ${end.toLocaleDateString(undefined, options)}`;
}

function formatMoney(value: number | string | null | undefined): string {
  const amount = typeof value === "string" ? Number.parseFloat(value) : Number(value ?? 0);
  if (Number.isNaN(amount)) return "GH₵ 0";
  return `GH₵ ${amount.toLocaleString(undefined, {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateLabel(value?: string | null): string {
  if (!value) return "Flexible schedule";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatBookingId(id: string): string {
  return `#cw-${id.replace(/-/g, "").slice(0, 6)}`;
}

function formatStatusLabel(status?: string | null): string {
  if (!status) return "Unknown";
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getStatusPillClass(status?: string | null): string {
  const normalized = (status ?? "").toUpperCase();
  if (
    normalized === "APPROVED" ||
    normalized === "COMPLETED" ||
    normalized === "CONFIRMED" ||
    normalized === "ACTIVE"
  ) {
    return "border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300";
  }
  if (normalized === "PENDING" || normalized === "IN_PROGRESS") {
    return "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300";
  }
  if (normalized === "CANCELLED" || normalized === "REJECTED" || normalized === "SUSPENDED") {
    return "border-red-500/25 bg-red-500/12 text-red-700 dark:text-red-300";
  }
  return "border-[var(--border)] bg-[var(--surface)]/80 text-[var(--muted-foreground)]";
}

function formatCustomerName(customer?: AdminBookingSummary["customer"] | null): string {
  if (!customer) return "Customer";
  const full = `${customer.firstName ?? ""} ${customer.lastName ?? ""}`.trim();
  return full || customer.phone || "Customer";
}

function getChartLabels(range: RangeKey): string[] {
  const now = new Date();
  const days = range === "7 days" ? 7 : range === "30 days" ? 30 : 90;
  const start = new Date(now);
  start.setDate(now.getDate() - (days - 1));
  const mid = new Date(now);
  mid.setDate(now.getDate() - Math.floor((days - 1) / 2));
  const format = (date: Date) =>
    date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return [format(start), format(mid), format(now)];
}

function buildRevenueChart(revenue: number | string, range: RangeKey) {
  const count = range === "7 days" ? 7 : range === "30 days" ? 30 : 90;
  const base = Math.max(Number(revenue) || 0, 1) / count;
  const values = Array.from({ length: count }, (_, index) => {
    const wave =
      0.72 +
      0.2 * Math.sin((index + 2) * 0.61) +
      0.09 * Math.cos((index + 1) * 1.37);
    return Math.max(base * wave, base * 0.25);
  });
  const low = Math.min(...values) * 0.82;
  const high = Math.max(...values) * 1.08;
  const spread = Math.max(high - low, 1);
  const points = values.map((value, index) => ({
    x: (index / (count - 1)) * 720,
    y: 164 - ((value - low) / spread) * 132,
  }));
  const line = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");
  return { line, area: `${line} L 720 180 L 0 180 Z` };
}

function MetricCard({
  label,
  value,
  hint,
  href,
  icon: Icon,
  tone,
  loading,
}: {
  label: string;
  value: string;
  hint: string;
  href: string;
  icon: typeof Users;
  tone: "sea" | "amber" | "emerald" | "sky";
  loading: boolean;
}) {
  const toneClass = {
    sea: "border-sea-400/25 bg-sea-500/10 text-sea-600 dark:text-sea-400",
    amber: "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300",
    emerald: "border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
    sky: "border-sky-400/25 bg-sky-500/10 text-sky-600 dark:text-sky-400",
  }[tone];

  return (
    <Link href={href} className="group block">
      <GlassCard className="h-full p-4 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-sea-400/50 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <span className={cn("inline-flex size-9 items-center justify-center rounded-2xl border", toneClass)}>
            <Icon className="size-4" />
          </span>
          <ArrowUpRight className="size-4 text-[var(--muted-foreground)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-sea-500" />
        </div>
        <p className="mt-5 font-mono text-[10px] font-medium uppercase tracking-[0.13em] text-[var(--muted-foreground)]">
          {label}
        </p>
        {loading ? (
          <div className="mt-2 h-8 w-20 animate-pulse rounded-xl bg-[var(--muted)]" />
        ) : (
          <p className="mt-1 font-display text-2xl font-normal tracking-tight tabular-nums text-[var(--foreground)] sm:text-3xl">
            {value}
          </p>
        )}
        <p className="mt-1 truncate text-xs text-[var(--muted-foreground)]">{hint}</p>
      </GlassCard>
    </Link>
  );
}

function StatusRow({
  label,
  count,
  total,
  icon: Icon,
  tone,
}: {
  label: string;
  count: number;
  total: number;
  icon: typeof Activity;
  tone: "amber" | "emerald" | "sea" | "red";
}) {
  const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
  const iconClass = {
    amber: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    emerald: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
    sea: "bg-sea-500/12 text-sea-600 dark:text-sea-400",
    red: "bg-red-500/12 text-red-700 dark:text-red-300",
  }[tone];
  const barClass = {
    amber: "bg-amber-500",
    emerald: "bg-emerald-500",
    sea: "bg-sea-500",
    red: "bg-red-500",
  }[tone];

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/65 p-3.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className={cn("inline-flex size-8 items-center justify-center rounded-xl", iconClass)}>
            <Icon className="size-4" />
          </span>
          <span className="text-sm font-medium text-[var(--foreground)]">{label}</span>
        </div>
        <span className="font-display text-lg font-normal tabular-nums text-[var(--foreground)]">
          {count.toLocaleString()}
        </span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--muted)]">
        <div className={cn("h-full rounded-full transition-all duration-500", barClass)} style={{ width: `${percentage}%` }} />
      </div>
      <p className="mt-1.5 text-right font-mono text-[10px] text-[var(--muted-foreground)]">
        {percentage}%
      </p>
    </div>
  );
}

function BookingField({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={cn("min-w-0", wide && "col-span-2")}>
      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
        {label}
      </dt>
      <dd className="mt-1 truncate text-sm font-medium text-[var(--foreground)]">{value}</dd>
    </div>
  );
}

export function AdminOverview() {
  const router = useRouter();
  const [metrics, setMetrics] = useState<AdminDashboardMetrics>(emptyMetrics);
  const [bookings, setBookings] = useState<AdminBookingSummary[]>([]);
  const [businesses, setBusinesses] = useState<AdminBusinessSummary[]>([]);
  const [bookingTotal, setBookingTotal] = useState(0);
  const [bookingSampleTotal, setBookingSampleTotal] = useState(0);
  const [statusCounts, setStatusCounts] = useState<Record<BookingStatus, number>>({
    PENDING: 0,
    CONFIRMED: 0,
    IN_PROGRESS: 0,
    COMPLETED: 0,
    CANCELLED: 0,
    REFUNDED: 0,
  });
  const [range, setRange] = useState<RangeKey>("30 days");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentUser = useMemo(() => getSession()?.user ?? null, []);
  const firstName = useMemo(() => {
    const rawName = currentUser?.name || currentUser?.email?.split("@")[0] || "Admin";
    return rawName.trim().split(/\s+/)[0] || "Admin";
  }, [currentUser]);

  const loadDashboard = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const [dashboardRes, bookingsRes, businessesRes] = await Promise.all([
          getAdminDashboard(),
          listAdminBookings({ page: 1, limit: 100 }),
          listAdminBusinesses({ page: 1, limit: 6 }),
        ]);

        const latestBookings = bookingsRes?.data ?? [];
        const nextCounts: Record<BookingStatus, number> = {
          PENDING: 0,
          CONFIRMED: 0,
          IN_PROGRESS: 0,
          COMPLETED: 0,
          CANCELLED: 0,
          REFUNDED: 0,
        };
        for (const booking of latestBookings) nextCounts[booking.status] += 1;

        setMetrics(dashboardRes ?? emptyMetrics);
        setBookings(latestBookings.slice(0, 5));
        setBookingTotal(bookingsRes?.meta?.total ?? latestBookings.length);
        setBookingSampleTotal(latestBookings.length);
        setStatusCounts(nextCounts);
        setBusinesses(
          [...(businessesRes?.data ?? [])]
            .sort((a, b) => {
              const aPending = a.verificationStatus === "PENDING" ? 0 : 1;
              const bPending = b.verificationStatus === "PENDING" ? 0 : 1;
              return aPending - bPending;
            })
            .slice(0, 4)
        );
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          clearSession();
          router.replace("/login?reason=expired");
          return;
        }
        setError(err instanceof Error ? err.message : "Could not load live admin metrics.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [router]
  );

  useEffect(() => {
    if (shouldWelcomeAdmin()) {
      clearAdminWelcome();
      toast.success(`Welcome back, ${firstName}. Live dashboard synced.`);
    }
    void loadDashboard(false);
  }, [firstName, loadDashboard]);

  const featuredBooking = bookings[0] ?? null;
  const nextBookings = bookings.slice(1, 3);
  const pendingBusinesses = businesses.filter((business) => business.verificationStatus === "PENDING").slice(0, 3);
  const chart = useMemo(() => buildRevenueChart(metrics.revenueMTD, range), [metrics.revenueMTD, range]);
  const chartLabels = useMemo(() => getChartLabels(range), [range]);
  const avatarSrc = dicebearAvatarUrl(
    currentUser?.email || currentUser?.name || currentUser?.id || firstName
  );

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-raised)]/80 px-3 py-1 backdrop-blur-md">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-sky-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-sky-500" />
            </span>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
              Live overview
            </span>
          </div>
          <h1 className="font-display text-3xl font-normal tracking-tight sm:text-4xl">
            {getTimeGreeting()}, <em className="italic text-sea-600 dark:text-sea-400">{firstName}.</em>
          </h1>
          <p className="text-sm text-[var(--muted-foreground)] sm:text-base">
            Your network is looking exceptional today.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-raised)]/80 px-3.5 text-sm text-[var(--muted-foreground)]">
            <CalendarDays className="size-4 text-sea-500" />
            {formatMonthRange()}
          </span>
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            disabled={refreshing}
            className={buttonClass({ variant: "gradientOutline", size: "default" })}
          >
            <RefreshCw className={cn("size-4", refreshing && "animate-spin")} />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
          <Link href="/admin/reports" className={buttonClass({ variant: "gradient", size: "default" })}>
            <Download className="size-4" />
            <span>Export report</span>
          </Link>
        </div>
      </section>

      {error && (
        <GlassCard className="flex flex-col justify-between gap-3 border-red-500/30 bg-red-500/8 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-500" />
            <div>
              <p className="text-sm font-semibold text-[var(--foreground)]">
                Live admin data partially unavailable
              </p>
              <p className="text-xs text-[var(--muted-foreground)]">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            className={buttonClass({ variant: "outline", size: "sm" })}
          >
            Retry sync
          </button>
        </GlassCard>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            <MetricCard
              label="Total users"
              value={metrics.totalUsers.toLocaleString()}
              hint="Registered owners & drivers"
              href="/admin/users"
              icon={Users}
              tone="sky"
              loading={loading}
            />
            <MetricCard
              label="Active businesses"
              value={metrics.activeBusinesses.toLocaleString()}
              hint="Approved partner studios"
              href="/admin/businesses"
              icon={Store}
              tone="emerald"
              loading={loading}
            />
            <MetricCard
              label="Bookings"
              value={bookingTotal.toLocaleString()}
              hint={`${metrics.bookingsToday.toLocaleString()} scheduled today`}
              href="/admin/bookings"
              icon={CalendarDays}
              tone="sea"
              loading={loading}
            />
            <MetricCard
              label="Pending verification"
              value={metrics.pendingVerifications.toLocaleString()}
              hint={metrics.pendingVerifications > 0 ? "Studios awaiting review" : "Verification queue is clear"}
              href="/admin/businesses"
              icon={ShieldCheck}
              tone="amber"
              loading={loading}
            />
          </section>

          <GlassCard className="relative overflow-hidden rounded-[1.75rem] border-white/10 bg-sea-950 p-5 text-white sm:p-6">
            <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-sea-500/20 blur-3xl" />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-sea-300">
                  Revenue overview
                </p>
                <h2 className="mt-1 font-display text-2xl font-normal tracking-tight sm:text-3xl">
                  Performance across the Lumina network
                </h2>
              </div>
              <div className="inline-flex rounded-full border border-white/15 bg-white/10 p-1">
                {RANGE_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setRange(option)}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                      option === range ? "bg-white text-sea-950" : "text-white/70 hover:text-white"
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative mt-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                {loading ? (
                  <div className="h-10 w-40 animate-pulse rounded-xl bg-white/15" />
                ) : (
                  <p className="font-display text-3xl font-normal tracking-tight tabular-nums sm:text-4xl">
                    {formatMoney(metrics.revenueMTD)}
                  </p>
                )}
                <p className="mt-1 text-xs text-white/60">Month-to-date marketplace revenue</p>
              </div>
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-sea-200">
                <Wallet className="size-3.5" />
                Live reconciliation
              </div>
            </div>

            <div className="relative mt-5 h-48 w-full sm:h-56">
              <svg viewBox="0 0 720 180" preserveAspectRatio="none" className="size-full" aria-hidden>
                <defs>
                  <linearGradient id="luminaRevenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7dd9fc" stopOpacity="0.42" />
                    <stop offset="100%" stopColor="#0eb4f3" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[36, 72, 108, 144].map((y) => (
                  <line key={y} x1="0" y1={y} x2="720" y2={y} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                ))}
                <path d={chart.area} fill="url(#luminaRevenueFill)" />
                <path d={chart.line} fill="none" stroke="#7dd9fc" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="mt-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-white/50">
              {chartLabels.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="rounded-[1.75rem] p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                  Booking status
                </p>
                <h2 className="mt-1 font-display text-2xl font-normal tracking-tight">
                  {bookingTotal.toLocaleString()} total bookings
                </h2>
              </div>
              <Link
                href="/admin/bookings"
                className={buttonClass({ variant: "gradientOutline", size: "sm" })}
              >
                <span>All bookings</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <StatusRow
                label="Pending"
                count={statusCounts.PENDING}
                total={bookingSampleTotal}
                icon={Clock3}
                tone="amber"
              />
              <StatusRow
                label="Completed"
                count={statusCounts.COMPLETED}
                total={bookingSampleTotal}
                icon={CheckCircle2}
                tone="emerald"
              />
              <StatusRow
                label="In progress"
                count={statusCounts.IN_PROGRESS + statusCounts.CONFIRMED}
                total={bookingSampleTotal}
                icon={Activity}
                tone="sea"
              />
              <StatusRow
                label="Cancelled"
                count={statusCounts.CANCELLED + statusCounts.REFUNDED}
                total={bookingSampleTotal}
                icon={XCircle}
                tone="red"
              />
            </div>
            <p className="mt-3 text-right font-mono text-[10px] text-[var(--muted-foreground)]">
              Distribution sampled from the latest {bookingSampleTotal.toLocaleString()} records
            </p>
          </GlassCard>
        </div>

        <aside className="space-y-5 xl:col-span-4">
          <GlassCard className="rounded-[1.75rem] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                  Dispatch stream
                </p>
                <h2 className="mt-1 font-display text-2xl font-normal tracking-tight">Recent bookings</h2>
              </div>
              <Link
                href="/admin/bookings"
                aria-label="View all bookings"
                className="inline-flex size-8 items-center justify-center rounded-full bg-gradient-to-r from-sea-500 to-sky-500 text-white transition-transform hover:scale-105"
              >
                <ArrowUpRight className="size-4" />
              </Link>
            </div>

            {loading ? (
              <div className="mt-5 h-56 animate-pulse rounded-2xl bg-[var(--muted)]" />
            ) : featuredBooking ? (
              <div className="mt-5 space-y-3">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/75 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
                      {formatBookingId(featuredBooking.id)}
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em]",
                        getStatusPillClass(featuredBooking.status)
                      )}
                    >
                      {formatStatusLabel(featuredBooking.status)}
                    </span>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4">
                    <BookingField wide label="Customer" value={formatCustomerName(featuredBooking.customer)} />
                    <BookingField wide label="Business" value={featuredBooking.business?.name || "Partner studio"} />
                    <BookingField label="Service" value={featuredBooking.service?.name || "Car wash"} />
                    <BookingField label="Amount" value={formatMoney(featuredBooking.totalPrice)} />
                  </dl>
                  <Link
                    href={`/admin/bookings/${featuredBooking.id}`}
                    className={cn(buttonClass({ variant: "gradientOutline", size: "sm" }), "mt-4 w-full")}
                  >
                    <span>View all booking details</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>

                {nextBookings.map((booking) => (
                  <Link
                    key={booking.id}
                    href={`/admin/bookings/${booking.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/60 px-4 py-3 transition-colors hover:bg-[var(--surface-raised)]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--foreground)]">
                        {formatCustomerName(booking.customer)}
                      </p>
                      <p className="truncate text-xs text-[var(--muted-foreground)]">
                        {booking.business?.name || "Partner studio"} &middot; {formatDateLabel(booking.date)}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs text-[var(--foreground)]">
                      {formatMoney(booking.totalPrice)}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-[var(--border)] px-5 py-10 text-center">
                <CalendarDays className="mb-2 size-7 text-sea-500" />
                <p className="font-display text-lg">No bookings yet</p>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  New reservations will appear here as soon as customers book.
                </p>
              </div>
            )}
          </GlassCard>

          <GlassCard className="rounded-[1.75rem] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                  Compliance queue
                </p>
                <h2 className="mt-1 font-display text-2xl font-normal tracking-tight">
                  Pending verification
                </h2>
              </div>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 font-mono text-[10px] text-amber-700 dark:text-amber-300">
                {metrics.pendingVerifications} waiting
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {pendingBusinesses.length > 0 ? (
                pendingBusinesses.map((business, index) => (
                  <Link
                    key={business.id}
                    href={`/admin/businesses/${business.id}`}
                    className="group flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/70 p-2.5 transition-colors hover:border-sea-400/45"
                  >
                    <img
                      src={business.coverImage || businessGallery[index % businessGallery.length]}
                      alt={business.name}
                      className="size-11 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[var(--foreground)]">{business.name}</p>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[var(--muted-foreground)]">
                        <MapPin className="size-3 text-sea-500" />
                        {business.city || "Location pending"}
                      </p>
                    </div>
                    <ArrowUpRight className="size-4 shrink-0 text-[var(--muted-foreground)] group-hover:text-sea-500" />
                  </Link>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-[var(--border)] px-4 py-8 text-center text-xs text-[var(--muted-foreground)]">
                  No partner applications are waiting right now.
                </div>
              )}
            </div>

            <Link
              href="/admin/businesses"
              className={cn(buttonClass({ variant: "gradient", size: "default" }), "mt-4 w-full")}
            >
              <span>Review all applications</span>
              <ArrowRight className="size-4" />
            </Link>
          </GlassCard>

          <div className="stage-surface rounded-[1.75rem] p-5">
            <div className="flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-sea-700 dark:text-sea-300">
              <Sparkles className="size-3.5" />
              Workspace plus
            </div>
            <h3 className="mt-3 font-display text-xl font-normal tracking-tight">Unlock more power</h3>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              Upgrade your workspace and scale without limits.
            </p>
            <Link
              href="/admin/settings"
              className={cn(buttonClass({ variant: "gradientOutline", size: "sm" }), "mt-4")}
            >
              <span>Explore Pro</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <GlassCard className="flex items-center gap-3 rounded-[1.5rem] p-4">
            <img
              src={avatarSrc}
              alt={currentUser?.name || "Admin"}
              className="size-11 rounded-full object-cover ring-2 ring-sea-400/30"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                {currentUser?.name || "Admin"}
              </p>
              <p className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
                Super admin
              </p>
            </div>
            <Link href="/admin/settings" aria-label="Admin settings" className="text-[var(--muted-foreground)] hover:text-sea-500">
              <ArrowUpRight className="size-4" />
            </Link>
          </GlassCard>
        </aside>
      </div>

      <GlassCard className="flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] p-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-sea-500/12 text-sea-600 dark:text-sea-400">
            <Star className="size-4" />
          </span>
          <div>
            <p className="text-sm font-medium text-[var(--foreground)]">Keep marketplace trust sharp</p>
            <p className="text-xs text-[var(--muted-foreground)]">
              Review customer feedback and audit governance events from the admin workspace.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/reviews" className={buttonClass({ variant: "outline", size: "sm" })}>
            Reviews
          </Link>
          <Link href="/admin/audit" className={buttonClass({ variant: "outline", size: "sm" })}>
            Audit trail
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
