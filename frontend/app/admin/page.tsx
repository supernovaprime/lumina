"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  History,
  RefreshCw,
  ShieldCheck,
  Store,
  UserPlus,
  XCircle,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import {
  ApiError,
  createAdminActivityLog,
  getAdminDashboard,
  listAdminActivityLogs,
  type AdminDashboardMetrics,
} from "@/lib/api";
import { clearAdminWelcome, clearSession, getSession, shouldWelcomeAdmin, type AuthSession } from "@/lib/auth";
import { Confetti, type ConfettiRef } from "@/components/ui/confetti";
import { buttonClass } from "@/components/ui/button";
import { AdminPageHeading } from "@/components/dashboard/AdminPageHeading";
import { AdminStatCard } from "@/components/dashboard/AdminStatCard";
import { cn } from "@/lib/utils";

type LoadState = "loading" | "ready" | "error";

type ActivityStatus = "success" | "failed";

type ActivityEntry = {
  id: string;
  actorId: string;
  title: string;
  detail: string;
  status: ActivityStatus;
  source: string;
  createdAt: string;
  updatedAt: string;
};

const ACTIVITY_STORAGE_KEY = "lumina.admin.activity";

function persistActivityLog(entries: ActivityEntry[]) {
  try {
    window.localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    return;
  }
}

const countFormatter = new Intl.NumberFormat("en-US");

function formatCount(value: number): string {
  return countFormatter.format(value);
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    currencyDisplay: "narrowSymbol",
    notation: value >= 10000 ? "compact" : "standard",
    maximumFractionDigits: value >= 10000 ? 1 : 2,
  }).format(value);
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const confettiRef = useRef<ConfettiRef>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [metrics, setMetrics] = useState<AdminDashboardMetrics | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [activityLog, setActivityLog] = useState<ActivityEntry[]>([]);

  const pushActivity = useCallback(
    (entry: Omit<ActivityEntry, "id" | "createdAt" | "updatedAt">) => {
      const now = new Date().toISOString();
      const item: ActivityEntry = {
        ...entry,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: now,
        updatedAt: now,
      };

      setActivityLog((current) => {
        const next = [item, ...current].slice(0, 10);
        persistActivityLog(next);
        return next;
      });

      void createAdminActivityLog({
        title: entry.title,
        detail: entry.detail,
        status: entry.status,
        source: entry.source,
      }).catch(() => undefined);
    },
    []
  );

  const loadActivity = useCallback(async () => {
    try {
      const result = await listAdminActivityLogs({ page: 1, limit: 10 });
      setActivityLog(result.data.slice(0, 10));
    } catch {
      try {
        const stored = window.localStorage.getItem(ACTIVITY_STORAGE_KEY);
        if (!stored) return;
        const parsed = JSON.parse(stored) as ActivityEntry[];
        if (Array.isArray(parsed)) setActivityLog(parsed.slice(0, 10));
      } catch {
        setActivityLog([]);
      }
    }
  }, []);

  useEffect(() => {
    void loadActivity();
  }, [loadActivity]);

  const load = useCallback(async () => {
    setState("loading");
    setError("");

    try {
      const result = await getAdminDashboard();
      setMetrics(result);
      setUpdatedAt(new Date());
      setState("ready");
      pushActivity({
        actorId: session?.user.id ?? "admin",
        title: "Dashboard metrics loaded",
        detail: "Platform overview refreshed successfully.",
        status: "success",
        source: "dashboard",
      });
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "We couldn't load the platform metrics.";

      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        clearSession();
        toast.error(
          err.status === 401 ? "Session expired" : "Admin access required",
          {
            description:
              err.status === 401
                ? "Please sign in again to continue to the admin console."
                : "Your account no longer has admin access.",
          }
        );
        pushActivity({
          actorId: session?.user.id ?? "admin",
          title: "Dashboard access failed",
          detail: message,
          status: "failed",
          source: "dashboard",
        });
        router.replace("/login");
        return;
      }

      setError(message);
      setState("error");
      pushActivity({
        actorId: session?.user.id ?? "admin",
        title: "Dashboard metrics failed",
        detail: message,
        status: "failed",
        source: "dashboard",
      });
    }
  }, [pushActivity, router, session?.user.id]);

  useEffect(() => {
    setSession(getSession());
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    if (!shouldWelcomeAdmin()) return;

    const colors = ["#0eb4f3", "#72d9ff", "#f7c948", "#fde68a", "#ffffff"];
    const timers = [
      window.setTimeout(() => {
        const instance = confettiRef.current;
        if (!instance) return;

        clearAdminWelcome();
        instance.fire({
          particleCount: 70,
          spread: 70,
          startVelocity: 42,
          decay: 0.92,
          gravity: 0.9,
          ticks: 160,
          scalar: 0.9,
          colors,
          origin: { x: 0.18, y: 0.42 },
        });
        instance.fire({
          particleCount: 70,
          spread: 70,
          startVelocity: 42,
          decay: 0.92,
          gravity: 0.9,
          ticks: 160,
          scalar: 0.9,
          colors,
          origin: { x: 0.82, y: 0.42 },
        });
      }, 350),
      window.setTimeout(() => {
        confettiRef.current?.fire({
          particleCount: 55,
          spread: 100,
          startVelocity: 36,
          decay: 0.94,
          gravity: 0.85,
          ticks: 140,
          scalar: 0.85,
          colors,
          origin: { x: 0.5, y: 0.3 },
        });
      }, 610),
    ];

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const todayLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(new Date()),
    []
  );

  const customer = session?.customer as
    | { firstName?: string; lastName?: string }
    | null
    | undefined;
  const displayName =
    customer?.firstName?.trim() ||
    session?.user.email?.split("@")[0] ||
    "Administrator";

  const bookingsToday = metrics?.bookingsToday ?? 0;
  const revenue = Number(metrics?.revenueMTD ?? 0);
  const activeBusinesses = metrics?.activeBusinesses ?? 0;
  const pendingVerifications = metrics?.pendingVerifications ?? 0;
  const totalUsers = metrics?.totalUsers ?? 0;

  const logQuickAction = (title: string, detail: string) => {
    pushActivity({
      actorId: session?.user.id ?? "admin",
      title,
      detail,
      status: "success",
      source: "dashboard",
    });
  };

  const formatActivityTime = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "short",
    }).format(date);
  };

  return (
    <div className="space-y-3">
      <AdminPageHeading
        eyebrow="Platform overview"
        title="Dashboard"
        description="Your command centre for bookings, partners, revenue, and the verification queue."
        actions={
          <>
            <button
              type="button"
              onClick={() => void load()}
              disabled={state === "loading"}
              className={buttonClass({
                variant: "gradientOutline",
                size: "default",
                className: "font-mono text-label uppercase tracking-[0.12em]",
              })}
            >
              <RefreshCw
                aria-hidden="true"
                className={cn("size-4", state === "loading" && "animate-spin")}
              />
              Refresh
            </button>
            <Link
              href="/admin/businesses?status=PENDING"
              className={buttonClass({
                variant: "gradient",
                size: "default",
                className: "font-mono text-label uppercase tracking-[0.12em]",
              })}
            >
              Review verifications
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </>
        }
      />

      {/* Profile Card */}
      <section className="profile-card" aria-labelledby="profile-name">
        <Confetti ref={confettiRef} className="z-20" />
        <div className="hero-main">
          <div className="onboarding-art" aria-hidden="true">
            <img
              src="/assets/Onboarding-cuate.svg"
              alt=""
              width={280}
              height={240}
              loading="eager"
              decoding="async"
            />
          </div>
          <div className="hero-details">
            <div className="hero-content">
              <div className="hero-copy">
                <div className="identity">
                  <div className="identity-kicker">
                    <span className="role-pill font-mono text-label uppercase tracking-[0.12em]">Administrator</span>
                    <span className="status-pill font-mono text-label uppercase tracking-[0.12em]">Active</span>
                    <span className="self-pill font-mono text-label uppercase tracking-[0.12em]">Platform admin</span>
                  </div>
                  <h2 id="profile-name" className="identity-name font-display text-title sm:text-h3">
                    {displayName}
                  </h2>
                  <div className="contact font-mono text-caption">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>
                    {session?.user.email}
                    <span className="verified font-mono text-label uppercase tracking-[0.12em]">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <path d="m5 12 4 4L19 6" />
                      </svg>
                      Email verified
                    </span>
                  </div>
                </div>
                <div className="hero-buttons">
                  <Link
                    href="/admin/reports"
                    className={buttonClass({
                      variant: "gradient",
                      size: "default",
                      className: "font-mono text-label uppercase tracking-[0.12em]",
                    })}
                  >
                    Generate report
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                  <Link
                    href="/admin/audit"
                    className={buttonClass({
                      variant: "gradientOutline",
                      size: "default",
                      className: "font-mono text-label uppercase tracking-[0.12em]",
                    })}
                  >
                    Audit trail
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <div className="section-title">
        <div>
          <h3>Platform metrics</h3>
          <p>Key indicators for {todayLabel}</p>
        </div>
        <span className="range">Live data · Cached 60s</span>
      </div>
      <section className="stats" aria-label="Platform statistics">
        <AdminStatCard
          icon={CalendarDays}
          trend="Since midnight"
          label="Bookings today"
          value={!metrics ? "—" : formatCount(bookingsToday)}
          foot="Created since midnight"
        />
        <AdminStatCard
          icon={Wallet}
          trend="This month"
          label="Revenue MTD"
          value={!metrics ? "—" : formatCurrency(revenue)}
          foot="Completed payments · GHS"
          tone="sky"
        />
        <AdminStatCard
          icon={Store}
          trend="Verified"
          label="Active businesses"
          value={!metrics ? "—" : formatCount(activeBusinesses)}
          foot="Verified and live"
        />
        <AdminStatCard
          icon={ShieldCheck}
          trend={pendingVerifications > 0 ? "Needs review" : "Queue clear"}
          label="Pending verifications"
          value={!metrics ? "—" : formatCount(pendingVerifications)}
          foot="Awaiting admin review"
          tone={pendingVerifications > 0 ? "amber" : "sea"}
        />
      </section>

      {/* Needs Attention */}
      {pendingVerifications > 0 && (
        <section
          className="panel"
          style={{
            borderColor: "var(--color-amber-300)",
            background: "var(--color-amber-50)",
          }}
        >
          <div className="panel-head">
            <div>
              <h3>Needs attention</h3>
              <p>{pendingVerifications} business{pendingVerifications === 1 ? "" : "es"} awaiting verification</p>
            </div>
          </div>
          <div className="p-4" style={{ background: "var(--surface-raised)" }}>
            <Link href="/admin/businesses?status=PENDING" className="btn dark">
              Open queue
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </section>
      )}

      {/* Quick Actions + Activity Ledger */}
      <div className="section-title">
        <div>
          <h3>Quick Actions</h3>
          <p>Launch the most common admin tasks and review recent activity</p>
        </div>
      </div>
      <section className="quick-actions-layout" aria-label="Quick actions and activity ledger">
        <div className="panel quick-actions-panel">
          <div className="panel-head">
            <div>
              <h3>Shortcuts</h3>
              <p>One click to the work that matters</p>
            </div>
            <span className="range">8 actions</span>
          </div>
          <div className="quick-action-list">
            {[
              { href: "/admin/users", label: "Create user", description: "Add a customer or partner", icon: UserPlus, activity: "Create user shortcut opened" },
              { href: "/admin/bookings", label: "Add bookings", description: "Review and schedule bookings", icon: CalendarPlus, activity: "Add bookings shortcut opened" },
              { href: "/admin/reports", label: "View reports", description: "Export CSV reports", icon: FileText, activity: "View reports shortcut opened" },
              { href: "/admin/businesses?status=PENDING", label: "Verify queue", description: "Clear pending businesses", icon: ClipboardCheck, activity: "Verification queue shortcut opened" },
              { href: "/admin/audit", label: "Audit trail", description: "Inspect platform activity", icon: History, activity: "Audit trail shortcut opened" },
              { href: "/admin/users", label: "Manage users", description: "Accounts, roles, and access", icon: Users, activity: "Manage users shortcut opened" },
              { href: "/admin/businesses", label: "Manage businesses", description: "Verification and status", icon: Store, activity: "Manage businesses shortcut opened" },
              { href: "/admin/reviews", label: "Moderate reviews", description: "Hidden and visible content", icon: ShieldCheck, activity: "Review moderation shortcut opened" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => logQuickAction(item.label, item.activity)}
                  className="quick-action-btn group"
                >
                  <span className="quick-action-icon">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-body-sm font-semibold text-foreground">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block truncate font-mono text-[0.58rem] uppercase tracking-[0.12em] text-muted-foreground">
                      {item.description}
                    </span>
                  </span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="ml-auto size-4 shrink-0 text-muted group-hover:text-sea-600 transition-colors" aria-hidden="true">
                    <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="panel activity-ledger">
          <div className="panel-head">
            <div>
              <h3>Activity ledger</h3>
              <p>Latest 10 successes and failures from this dashboard</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="range">Live</span>
              <Link href="/admin/activity" className="btn" style={{ padding: "8px 11px" }}>
                View Full Activity Ledger
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4" aria-hidden="true">
                  <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            </div>
          </div>
          <div
            className="activity-list"
            role="log"
            aria-live="polite"
            aria-label="Recent dashboard activity"
          >
            {activityLog.length === 0 ? (
              <div className="activity-empty">
                <History aria-hidden="true" className="size-5" />
                <p className="font-display text-body-sm font-semibold text-foreground">
                  No activity yet
                </p>
                <p className="font-mono text-[0.58rem] uppercase tracking-[0.14em] text-muted-foreground">
                  Dashboard actions will appear here
                </p>
              </div>
            ) : (
              activityLog.map((entry) => {
                const failed = entry.status === "failed";
                const StatusIcon = failed ? XCircle : CheckCircle2;

                return (
                  <div
                    key={entry.id}
                    className={cn(
                      "activity-entry",
                      failed ? "activity-entry--failed" : "activity-entry--success",
                    )}
                  >
                    <StatusIcon aria-hidden="true" className="size-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-body-sm font-semibold text-foreground">
                        {entry.title}
                      </p>
                      <p className="mt-0.5 truncate text-caption text-muted-foreground">
                        {entry.detail}
                      </p>
                    </div>
                    <time
                      dateTime={entry.createdAt}
                      className="shrink-0 font-mono text-[0.55rem] uppercase tracking-[0.12em] text-muted-foreground"
                    >
                      {formatActivityTime(entry.createdAt)}
                    </time>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Error State */}
      {state === "error" && (
        <div
          className="panel"
          style={{
            borderColor: "var(--color-amber-300)",
            background: "var(--color-amber-50)",
          }}
        >
          <div className="p-4 flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <path d="M12 9v4M12 17h.01" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <div>
              <p className="font-medium text-foreground">Metrics are temporarily unavailable</p>
              <p className="text-caption text-muted mt-1">{error}</p>
            </div>
            <button type="button" onClick={() => void load()} className="btn ml-auto" style={{ padding: "8px 12px" }}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Try again
            </button>
          </div>
        </div>
      )}

      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-label text-muted">
        <span>Source: <code className="font-mono">GET /api/v1/admin/dashboard</code></span>
        <span aria-hidden="true">·</span>
        <span>server-cached for 60 seconds</span>
      </p>
    </div>
  );
}