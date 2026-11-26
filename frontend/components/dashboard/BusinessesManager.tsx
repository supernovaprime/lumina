"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { AdminPageHeading } from "@/components/dashboard/AdminPageHeading";
import { AdminStatCard } from "@/components/dashboard/AdminStatCard";
import { AdminPagination } from "@/components/dashboard/AdminPagination";
import { BusinessActionDialog } from "@/components/dashboard/BusinessActionDialog";
import {
  BusinessActiveBadge,
  BusinessAvatar,
  VerificationBadge,
} from "@/components/dashboard/BusinessBadges";
import {
  formatBusinessRating,
  getBusinessLocation,
} from "@/components/dashboard/business-utils";
import {
  formatUserCount,
  formatUserDate,
} from "@/components/dashboard/user-utils";
import { buttonClass } from "@/components/ui/button";
import {
  ApiError,
  deactivateAdminBusiness,
  getAdminBusiness,
  listAdminBusinesses,
  type AdminBusinessListQuery,
  type AdminBusinessSummary,
  type ApiListMeta,
  type VerificationStatus,
} from "@/lib/api";
import {
  getCachedBusinessDetail,
  getCachedBusinessList,
  invalidateAdminBusinessCache,
  setCachedBusinessDetail,
  setCachedBusinessList,
} from "@/lib/admin-business-cache";
import { clearSession } from "@/lib/auth";
import { cn } from "@/lib/utils";

type LoadState = "loading" | "ready" | "error";
type ActiveFilter = "all" | "active" | "inactive";
type ActionTarget = { business: AdminBusinessSummary };

const PAGE_SIZE = 10;

const statusFilters: Array<{
  value: VerificationStatus | "";
  label: string;
  icon: typeof Store;
}> = [
  { value: "", label: "All partners", icon: Store },
  { value: "PENDING", label: "Pending", icon: ShieldCheck },
  { value: "APPROVED", label: "Approved", icon: ShieldCheck },
  { value: "REJECTED", label: "Rejected", icon: X },
];

const emptyMeta: ApiListMeta = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 0,
};

export function BusinessesManager({
  initialStatus = "",
}: {
  initialStatus?: VerificationStatus | "";
}) {
  const router = useRouter();
  const requestRef = useRef(0);
  const prefetchedBusinessesRef = useRef(new Set<string>());
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<VerificationStatus | "">(initialStatus);
  const [activity, setActivity] = useState<ActiveFilter>("all");
  const [page, setPage] = useState(1);
  const [businesses, setBusinesses] = useState<AdminBusinessSummary[]>([]);
  const [meta, setMeta] = useState<ApiListMeta>(emptyMeta);
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [actionTarget, setActionTarget] = useState<ActionTarget | null>(null);
  const [actionPending, setActionPending] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 320);

    return () => window.clearTimeout(timer);
  }, [search]);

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
              ? "Please sign in again to manage partner businesses."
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

      const query: AdminBusinessListQuery = {
        q: debouncedSearch || undefined,
        status: status || undefined,
        isActive:
          activity === "all" ? undefined : activity === "active",
        page,
        limit: PAGE_SIZE,
      };

      const cached = force ? null : getCachedBusinessList(query);

      if (cached) {
        setBusinesses(cached.data);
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
        const result = await listAdminBusinesses(query);
        if (requestRef.current !== requestId) return;

        const nextMeta = result.meta ?? emptyMeta;
        setBusinesses(result.data);
        setMeta(nextMeta);
        setUpdatedAt(new Date());
        setState("ready");
        setCachedBusinessList(query, result.data, nextMeta);
      } catch (err) {
        if (requestRef.current !== requestId) return;
        if (handleAuthFailure(err)) return;

        setError(
          err instanceof ApiError
            ? err.message
            : "We couldn't load the partner directory."
        );
        setState("error");
      }
    },
    [activity, debouncedSearch, handleAuthFailure, page, status]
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

  const pendingOnPage = useMemo(
    () =>
      businesses.filter(
        (business) => business.verificationStatus === "PENDING"
      ).length,
    [businesses]
  );
  const liveOnPage = useMemo(
    () => businesses.filter((business) => business.isActive).length,
    [businesses]
  );
  const inactiveOnPage = businesses.length - liveOnPage;

  const hasFilters = Boolean(
    search || debouncedSearch || status || activity !== "all"
  );
  const showSkeleton = state === "loading" && businesses.length === 0;
  const isUpdating = state === "loading" && businesses.length > 0;
  const start = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const end = Math.min(meta.page * meta.limit, meta.total);

  function clearFilters() {
    setSearch("");
    setDebouncedSearch("");
    setStatus("");
    setActivity("all");
    setPage(1);
  }

  function prefetchBusiness(id: string) {
    if (
      prefetchedBusinessesRef.current.has(id) ||
      getCachedBusinessDetail(id)?.fresh
    ) {
      return;
    }

    prefetchedBusinessesRef.current.add(id);
    void getAdminBusiness(id)
      .then((result) => {
        setCachedBusinessDetail(id, result.data);
      })
      .catch(() => {
        prefetchedBusinessesRef.current.delete(id);
      });
  }

  function openDeactivate(business: AdminBusinessSummary) {
    setActionTarget({ business });
  }

  async function confirmDeactivate(reason: string) {
    if (!actionTarget || actionPending) return;

    setActionPending(true);

    try {
      const result = await deactivateAdminBusiness(
        actionTarget.business.id,
        reason || undefined
      );

      invalidateAdminBusinessCache(actionTarget.business.id);
      toast.success("Business deactivated", {
        description: result.data.message,
      });
      setActionTarget(null);
      await load(true);
    } catch (err) {
      if (handleAuthFailure(err)) return;

      toast.error("Couldn't deactivate the business", {
        description:
          err instanceof ApiError
            ? err.message
            : "Please try again in a moment.",
      });

      if (
        err instanceof ApiError &&
        (err.status === 404 || err.status === 409)
      ) {
        setActionTarget(null);
        await load(true);
      }
    } finally {
      setActionPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <AdminPageHeading
        eyebrow="Partner network"
        title="Business management"
        description="Review partner applications, keep the marketplace trustworthy, and take a business offline without losing its services, bookings, or history."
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
            Refresh directory
          </button>
        }
      />

      <section className="profile-card" aria-labelledby="businesses-heading">
        <div className="hero-top" aria-hidden="true"></div>
        <div className="hero-content">
          <div className="portrait" aria-label="Businesses">
            <Store className="size-23" aria-hidden="true" />
          </div>
          <div className="identity">
            <div className="identity-kicker">
              <span className="role-pill">Platform</span>
              <span className="status-pill">Partner network</span>
            </div>
            <h2 id="businesses-heading" className="identity-name">Business management</h2>
            <p className="contact" style={{ marginTop: "8px", fontSize: "12px", color: "var(--muted-foreground)" }}>
              Review partner applications, keep the marketplace trustworthy, and take a business offline without losing its services, bookings, or history.
            </p>
          </div>
                   
        </div>
        <dl className="meta-row">
          <div className="meta">
            <dt className="meta-label">Partners</dt>
            <dd className="meta-value">
              <Store className="size-13" aria-hidden="true" />
              {state === "error" && businesses.length === 0 ? "—" : formatUserCount(meta.total)}
            </dd>
          </div>
          <div className="meta">
            <dt className="meta-label">Pending here</dt>
            <dd className="meta-value">
              <ShieldCheck className="size-13" aria-hidden="true" style={{ color: "var(--color-amber-600)" }} />
              {showSkeleton ? "—" : formatUserCount(pendingOnPage)}
            </dd>
          </div>
          <div className="meta">
            <dt className="meta-label">Live here</dt>
            <dd className="meta-value">
              <CheckCircle2 className="size-13" aria-hidden="true" style={{ color: "var(--success)" }} />
              {showSkeleton ? "—" : formatUserCount(liveOnPage)}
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
          <h3>Partner snapshot</h3>
          <p>Verification and listing health across the current page</p>
        </div>
        <span className="range">
          Page {meta.page} of {Math.max(meta.totalPages, 1)}
        </span>
      </div>
      <section className="stats" aria-label="Business statistics">
        <AdminStatCard
          icon={Store}
          label="Partners"
          value={state === "error" && businesses.length === 0 ? "—" : formatUserCount(meta.total)}
          foot="Businesses matching the filters"
        />
        <AdminStatCard
          icon={ShieldCheck}
          label="Pending"
          value={showSkeleton ? "—" : formatUserCount(pendingOnPage)}
          foot="Awaiting verification here"
          tone="amber"
        />
        <AdminStatCard
          icon={CheckCircle2}
          label="Live"
          value={showSkeleton ? "—" : formatUserCount(liveOnPage)}
          foot="Active listings on this page"
          tone="sky"
        />
        <AdminStatCard
          icon={X}
          label="Inactive"
          value={showSkeleton ? "—" : formatUserCount(inactiveOnPage)}
          foot="Taken offline on this page"
          tone="red"
        />
      </section>

      {/* Filters */}
      <section className="panel" aria-label="Partner filters">
        <div className="panel-head">
          <div>
            <h3>Filters</h3>
            <p>Search, verification status, and listing state</p>
          </div>
        </div>
        <div className="p-4 space-y-4" style={{ background: "var(--surface-raised)" }}>
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="relative min-w-0 flex-1 xl:max-w-md">
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, city, or owner email…"
                aria-label="Search businesses by name, city, or owner email"
                className="w-full h-10 rounded-2xl border border-border bg-surface-raised pl-10 pr-10 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/[0.04] dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15"
              />
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground dark:text-sky-400/60"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-surface hover:text-foreground dark:hover:bg-white/10 dark:hover:text-paper"
                >
                  <X aria-hidden="true" className="size-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between xl:justify-end">
              <div role="group" aria-label="Filter businesses by verification status" className="flex flex-wrap items-center gap-1.5">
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
                        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-caption font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 dark:focus-visible:ring-sea-300/60",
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

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Store
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground dark:text-sky-400/60"
                  />
                  <select
                    value={activity}
                    onChange={(event) => {
                      setActivity(event.target.value as ActiveFilter);
                      setPage(1);
                    }}
                    aria-label="Filter businesses by listing state"
                    className="h-9 w-full appearance-none rounded-2xl border border-border/70 bg-surface-raised/60 pl-8 pr-8 text-caption font-medium text-foreground outline-none transition-[border-color,box-shadow] focus:border-primary/60 focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/[0.04] dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15 sm:w-auto"
                  >
                    <option value="all">Any listing state</option>
                    <option value="active">Live only</option>
                    <option value="inactive">Offline only</option>
                  </select>
                  <ChevronRight
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 rotate-90 text-muted-foreground dark:text-sky-400/60"
                  />
                </div>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border/60 bg-surface-raised/40 px-2.5 text-caption font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground dark:border-white/10 dark:bg-white/[0.03] dark:text-sky-300/70 dark:hover:border-sea-300/25 dark:hover:text-paper"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Error Banner */}
      {state === "error" && businesses.length > 0 && (
        <section className="panel" style={{ borderColor: "var(--color-amber-300)", background: "var(--color-amber-50)" }}>
          <div className="p-4 flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:text-amber-300">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <path d="M12 9v4M12 17h.01" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <div>
              <p className="font-medium text-foreground">Partner directory unavailable</p>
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

      {/* Businesses Table */}
      <section aria-label="Partner businesses" aria-busy={state === "loading"} className="panel">
        <div className="panel-head">
          <div className="flex items-center gap-2">
            <h3>Partners</h3>
            {isUpdating && (
              <Loader2 aria-hidden="true" className="size-3.5 animate-spin text-primary dark:text-sea-300" />
            )}
          </div>
          <p className="text-caption text-muted-foreground dark:text-sky-300/70" aria-live="polite">
            {showSkeleton
              ? "Loading partners…"
              : state === "error" && businesses.length === 0
              ? "Directory unavailable"
              : meta.total === 0
              ? "No partners found"
              : `Showing ${start}–${end} of ${formatUserCount(meta.total)}`}
          </p>
        </div>

        {showSkeleton ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-24 animate-pulse rounded-xl border border-border bg-muted/50 dark:bg-white/[0.055]" />
            ))}
          </div>
        ) : state === "error" && businesses.length === 0 ? (
          <div className="grid min-h-[18rem] place-items-center px-6 py-12 text-center">
            <div className="max-w-sm">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-primary/20 bg-primary/10 text-primary dark:border-sea-300/20 dark:bg-sea-400/10 dark:text-sea-200">
                <Store aria-hidden="true" className="size-5" />
              </span>
              <h3 className="mt-4 font-display text-title font-semibold text-foreground">Partner directory unavailable</h3>
              <p className="mt-1.5 text-body-sm text-muted-foreground dark:text-sky-300/70">{error}</p>
              <button type="button" onClick={() => void load(true)} className="btn mt-4" style={{ padding: "8px 12px" }}>
                <RefreshCw aria-hidden="true" className="size-4" />
                Try again
              </button>
            </div>
          </div>
        ) : businesses.length === 0 ? (
          <div className="grid min-h-[18rem] place-items-center px-6 py-12 text-center">
            <div className="max-w-sm">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-primary/20 bg-primary/10 text-primary dark:border-sea-300/20 dark:bg-sea-400/10 dark:text-sea-200">
                <Store aria-hidden="true" className="size-5" />
              </span>
              <h3 className="mt-4 font-display text-title font-semibold text-foreground">
                {hasFilters ? "No matching partners" : "No partners yet"}
              </h3>
              <p className="mt-1.5 text-body-sm text-muted-foreground dark:text-sky-300/70">
                {hasFilters
                  ? "Try a different name, city, owner email, verification status, or listing state."
                  : "Business applications will appear here as soon as a partner registers."}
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
                    <th>Partner</th>
                    <th>Verification</th>
                    <th>Status</th>
                    <th>Location</th>
                    <th>Services</th>
                    <th>Created</th>
                    <th style={{ width: "160px" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {businesses.map((business) => {
                    return (
                      <tr key={business.id} onClick={() => router.push(`/admin/businesses/${business.id}`)} style={{ cursor: "pointer" }} onMouseEnter={() => prefetchBusiness(business.id)}>
                        <td>
                          <div className="flex items-center gap-3">
                            <BusinessAvatar business={business} />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="truncate text-body font-medium text-foreground">{business.name}</p>
                                <VerificationBadge status={business.verificationStatus} />
                                <BusinessActiveBadge isActive={business.isActive} />
                              </div>
                              <p className="mt-1 truncate text-caption text-muted-foreground dark:text-sky-300/70">{business.email}</p>
                              <p className="mt-0.5 truncate font-mono text-[0.6rem] text-muted-foreground/80 dark:text-sky-400/55">Owner · {business.owner.email}</p>
                            </div>
                          </div>
                        </td>
                        <td><VerificationBadge status={business.verificationStatus} /></td>
                        <td><BusinessActiveBadge isActive={business.isActive} /></td>
                        <td className="text-caption text-muted-foreground dark:text-sky-300/70 truncate max-w-[10rem]">{getBusinessLocation(business)} · {business.zipCode}</td>
                        <td className="text-caption text-muted-foreground dark:text-sky-300/70">{formatUserCount(business._count.services)} service{business._count.services === 1 ? "" : "s"}</td>
                        <td className="text-caption text-muted-foreground dark:text-sky-300/70">{formatUserDate(business.createdAt)}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            {business.verificationStatus === "PENDING" ? (
                              <Link
                                href={`/admin/businesses/${business.id}`}
                                onMouseEnter={() => prefetchBusiness(business.id)}
                                className="btn"
                                style={{ padding: "6px 12px", fontSize: "10px" }}
                              >
                                <ShieldCheck aria-hidden="true" className="size-12" />
                                Review
                              </Link>
                            ) : (
                              <>
                                <Link
                                  href={`/admin/businesses/${business.id}`}
                                  onMouseEnter={() => prefetchBusiness(business.id)}
                                  className="btn"
                                  style={{ padding: "6px 12px", fontSize: "10px", background: "transparent", borderColor: "var(--border)", color: "var(--muted-foreground)" }}
                                >
                                  Open
                                </Link>
                                {business.isActive && (
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      openDeactivate(business);
                                    }}
                                    title={`Deactivate ${business.name}`}
                                    className="btn danger"
                                    style={{ padding: "6px 12px", fontSize: "10px" }}
                                  >
                                    Deactivate
                                  </button>
                                )}
                              </>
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
              itemLabel="partners"
              onPageChange={setPage}
            />
          </div>
        )}

        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-label text-muted-foreground dark:text-sky-400/60 mt-3">
          <span>Source: <code className="font-mono">GET /api/v1/admin/businesses</code></span>
          <span aria-hidden="true">·</span>
          <span>Search, filters, and pagination are server-backed</span>
        </p>
      </section>

      <BusinessActionDialog
        open={Boolean(actionTarget)}
        action="deactivate"
        displayName={actionTarget?.business.name ?? ""}
        email={actionTarget?.business.email ?? ""}
        pending={actionPending}
        onCancel={() => {
          if (!actionPending) setActionTarget(null);
        }}
        onConfirm={(reason) => void confirmDeactivate(reason)}
      />
    </div>
  );
}