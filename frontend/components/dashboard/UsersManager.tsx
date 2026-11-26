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
  CheckCircle2,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  UserPlus,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { AdminPageHeading } from "@/components/dashboard/AdminPageHeading";
import { AdminStatCard } from "@/components/dashboard/AdminStatCard";
import { AdminPagination } from "@/components/dashboard/AdminPagination";
import {
  AccountAvatar,
  RoleBadge,
  StatusBadge,
} from "@/components/dashboard/UserBadges";
import { UserStatusDialog } from "@/components/dashboard/UserStatusDialog";
import { UserDetailDialog } from "@/components/dashboard/UserDetailDialog";
import { CreateUserDialog } from "@/components/dashboard/CreateUserDialog";
import { EditUserDialog } from "@/components/dashboard/EditUserDialog";
import {
  formatUserCount,
  formatUserDate,
  formatUserDateTime,
  formatUserRelativeTime,
  getUserName,
  getUserInitials,
  getUserRoleLabel,
  roleDescriptions,
} from "@/components/dashboard/user-utils";
import { buttonClass } from "@/components/ui/button";
import {
  ApiError,
  activateAdminUser,
  createAdminUser,
  deactivateAdminUser,
  getAdminUser,
  listAdminUsers,
  type AdminUserListQuery,
  type AdminUserSummary,
  type ApiListMeta,
  type UserRole,
  updateAdminUser,
} from "@/lib/api";
import { clearSession, getSession } from "@/lib/auth";
import { cn } from "@/lib/utils";

type LoadState = "loading" | "ready" | "error";
type SortKey = "createdAt" | "lastLoginAt" | "email";
type SortOrder = "asc" | "desc";
type SortValue =
  | "createdAt:desc"
  | "createdAt:asc"
  | "lastLoginAt:desc"
  | "email:asc";

type StatusTarget = {
  user: AdminUserSummary;
  action: "activate" | "deactivate";
};

const PAGE_SIZE = 10;

const roleFilters: Array<{
  value: UserRole | "";
  label: string;
  icon: typeof Users;
}> = [
  { value: "", label: "Everyone", icon: Users },
  { value: "CUSTOMER", label: "Customers", icon: UserRound },
  { value: "BUSINESS", label: "Businesses", icon: Store },
  { value: "ADMIN", label: "Admins", icon: ShieldCheck },
];

const sortConfig: Record<
  SortValue,
  { label: string; sortBy: SortKey; sortOrder: SortOrder }
> = {
  "createdAt:desc": {
    label: "Newest accounts",
    sortBy: "createdAt",
    sortOrder: "desc",
  },
  "createdAt:asc": {
    label: "Oldest accounts",
    sortBy: "createdAt",
    sortOrder: "asc",
  },
  "lastLoginAt:desc": {
    label: "Recent sign-in",
    sortBy: "lastLoginAt",
    sortOrder: "desc",
  },
  "email:asc": {
    label: "Email A–Z",
    sortBy: "email",
    sortOrder: "asc",
  },
};

const emptyMeta: ApiListMeta = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 0,
};

function ActivitySummary({ user }: { user: AdminUserSummary }) {
  if (user.role === "ADMIN") {
    return (
      <span className="text-caption text-muted-foreground dark:text-sky-300/70">
        Platform access
      </span>
    );
  }

  if (user.customer) {
    return (
      <span className="text-caption text-muted-foreground dark:text-sky-300/70">
        <span className="font-medium text-foreground/90 dark:text-paper/90">
          {formatUserCount(user.customer.vehicleCount)}
        </span>{" "}
        vehicle{user.customer.vehicleCount === 1 ? "" : "s"} ·{" "}
        <span className="font-medium text-foreground/90 dark:text-paper/90">
          {formatUserCount(user.customer.bookingCount)}
        </span>{" "}
        booking{user.customer.bookingCount === 1 ? "" : "s"}
      </span>
    );
  }

  if (user.business) {
    return (
      <span className="text-caption text-muted-foreground dark:text-sky-300/70">
        <span className="font-medium text-foreground/90 dark:text-paper/90">
          {formatUserCount(user.business.serviceCount)}
        </span>{" "}
        service{user.business.serviceCount === 1 ? "" : "s"} ·{" "}
        <span className="font-medium text-foreground/90 dark:text-paper/90">
          {formatUserCount(user.business.bookingCount)}
        </span>{" "}
        booking{user.business.bookingCount === 1 ? "" : "s"}
      </span>
    );
  }

  return (
    <span className="text-caption text-muted-foreground dark:text-sky-300/70">
      No linked profile
    </span>
  );
}

export function UsersManager() {
  const router = useRouter();
  const requestRef = useRef(0);
  const prefetchedUsersRef = useRef(new Set<string>());
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [role, setRole] = useState<UserRole | "">("");
  const [sortValue, setSortValue] = useState<SortValue>("createdAt:desc");
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [meta, setMeta] = useState<ApiListMeta>(emptyMeta);
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [, setUpdatedAt] = useState<Date | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<StatusTarget | null>(null);
  const [statusPending, setStatusPending] = useState(false);
  const [detailUserId, setDetailUserId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [editUserData, setEditUserData] = useState<{
    email: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    role: UserRole;
    isActive: boolean;
  } | null>(null);
  const [editUserLoading, setEditUserLoading] = useState(false);

  const sort = sortConfig[sortValue];

  useEffect(() => {
    setCurrentUserId(getSession()?.user.id ?? null);
  }, []);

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
              ? "Please sign in again to manage platform accounts."
              : "Your account no longer has admin access.",
        }
      );
      router.replace("/login");
      return true;
    },
    [router]
  );

  const load = useCallback(async () => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setState("loading");
    setError("");

    const query: AdminUserListQuery = {
      q: debouncedSearch || undefined,
      role: role || undefined,
      page,
      limit: PAGE_SIZE,
      sortBy: sort.sortBy,
      sortOrder: sort.sortOrder,
    };

    try {
      const result = await listAdminUsers(query);
      if (requestRef.current !== requestId) return;

      setUsers(result.data);
      setMeta(result.meta ?? emptyMeta);
      setUpdatedAt(new Date());
      setState("ready");
    } catch (err) {
      if (requestRef.current !== requestId) return;
      if (handleAuthFailure(err)) return;

      setError(
        err instanceof ApiError
          ? err.message
          : "We couldn't load the account directory."
      );
      setState("error");
    }
  }, [debouncedSearch, handleAuthFailure, page, role, sort.sortBy, sort.sortOrder]);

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

  const activeOnPage = useMemo(
    () => users.filter((user) => user.isActive).length,
    [users]
  );
  const suspendedOnPage = users.length - activeOnPage;
  const roleCounts = useMemo(
    () => ({
      customers: users.filter((user) => user.role === "CUSTOMER").length,
      businesses: users.filter((user) => user.role === "BUSINESS").length,
      admins: users.filter((user) => user.role === "ADMIN").length,
    }),
    [users]
  );

  const hasFilters = Boolean(debouncedSearch || role || search);
  const showSkeleton = state === "loading" && users.length === 0;
  const isUpdating = state === "loading" && users.length > 0;
  const start = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const end = Math.min(meta.page * meta.limit, meta.total);

  function clearFilters() {
    setSearch("");
    setDebouncedSearch("");
    setRole("");
    setSortValue("createdAt:desc");
    setPage(1);
  }

  function openStatusDialog(user: AdminUserSummary) {
    setStatusTarget({
      user,
      action: user.isActive ? "deactivate" : "activate",
    });
  }

  function prefetchUser(id: string) {
    if (prefetchedUsersRef.current.has(id)) return;
    prefetchedUsersRef.current.add(id);
    void getAdminUser(id).catch(() => {
      prefetchedUsersRef.current.delete(id);
    });
  }

  async function confirmStatus(reason: string) {
    if (!statusTarget || statusPending) return;

    setStatusPending(true);

    try {
      const result =
        statusTarget.action === "deactivate"
          ? await deactivateAdminUser(
              statusTarget.user.id,
              reason || undefined
            )
          : await activateAdminUser(statusTarget.user.id);

      const status = result.data;
      const detail = [
        status.message,
        status.sessionsRevoked ? "Active sessions were revoked." : null,
        status.bookingsCancelled
          ? `${status.bookingsCancelled} upcoming booking${
              status.bookingsCancelled === 1 ? "" : "s"
            } cancelled.`
          : null,
      ]
        .filter(Boolean)
        .join(" ");

      toast.success(
        statusTarget.action === "deactivate"
          ? "Account suspended"
          : "Account restored",
        { description: detail }
      );

      setStatusTarget(null);
      await load();
    } catch (err) {
      if (handleAuthFailure(err)) return;

      toast.error(
        statusTarget.action === "deactivate"
          ? "Couldn't suspend the account"
          : "Couldn't restore the account",
        {
          description:
            err instanceof ApiError
              ? err.message
              : "Please try again in a moment.",
        }
      );

      if (err instanceof ApiError && err.status === 409) {
        setStatusTarget(null);
        await load();
      }
    } finally {
      setStatusPending(false);
    }
  }

  async function handleCreateUser(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    role: UserRole;
  }) {
    try {
      console.log('[UsersManager] Creating user:', { ...data, password: '[REDACTED]' });
      await createAdminUser(data);
      console.log('[UsersManager] User created successfully');
      toast.success("User created successfully");
      setCreateOpen(false);
      await load();
    } catch (err) {
      if (handleAuthFailure(err)) return;
      console.error('[UsersManager] Create user failed:', err);
      if (err instanceof ApiError) {
        console.error('[UsersManager] API Error details:', {
          status: err.status,
          code: err.code,
          message: err.message,
          details: err.details,
        });
      }
      toast.error("Couldn't create user", {
        description: err instanceof ApiError ? err.message : "Please try again.",
      });
    }
  }

  async function handleUpdateUser(
    id: string,
    data: { firstName?: string; lastName?: string; phone?: string; role?: UserRole; isActive?: boolean }
  ) {
    try {
      console.log('[UsersManager] Updating user:', id, data);
      await updateAdminUser(id, data);
      console.log('[UsersManager] User updated successfully');
      toast.success("User updated successfully");
      setEditUserId(null);
      await load();
    } catch (err) {
      if (handleAuthFailure(err)) return;
      console.error('[UsersManager] Update user failed:', err);
      if (err instanceof ApiError) {
        console.error('[UsersManager] API Error details:', {
          status: err.status,
          code: err.code,
          message: err.message,
          details: err.details,
        });
      }
      toast.error("Couldn't update user", {
        description: err instanceof ApiError ? err.message : "Please try again.",
      });
    }
  }

  function openEditDialog(user: AdminUserSummary) {
    setEditUserId(user.id);
    setEditUserLoading(true);
    getAdminUser(user.id)
      .then((result) => {
        setEditUserData({
          email: result.data.email,
          firstName: result.data.customer?.firstName || result.data.business?.name || "",
          lastName: result.data.customer?.lastName || "",
          phone: result.data.customer?.phone || null,
          role: result.data.role,
          isActive: result.data.isActive,
        });
      })
      .catch(() => {
        toast.error("Couldn't load user details");
      })
      .finally(() => {
        setEditUserLoading(false);
      });
  }

  return (
    <div className="space-y-3">
      <AdminPageHeading
        eyebrow="User directory"
        title="Account management"
        description="Search every Lumina account, inspect customer and business context, and suspend or restore access without leaving the console."
        actions={
          <>
            <button
              type="button"
              onClick={() => void load()}
              disabled={state === "loading"}
              className={buttonClass({ variant: "gradientOutline", size: "default" })}
            >
              <RefreshCw
                aria-hidden="true"
                className={cn("size-4", state === "loading" && "animate-spin")}
              />
              Refresh directory
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className={buttonClass({ variant: "gradient", size: "default" })}
            >
              <UserPlus className="size-4" aria-hidden="true" />
              Add user
            </button>
          </>
        }
      />

      <section className="profile-card users-profile-card" aria-labelledby="users-heading">
        <div className="hero-content">
          <div className="users-art">
            <img src="/assets/User%20research-bro.svg" alt="" width={150} height={130} />
          </div>
          <div className="identity">
            <div className="identity-kicker">
              <span className="role-pill">Platform</span>
              <span className="status-pill">Directory</span>
            </div>
            <h2 id="users-heading" className="identity-name">User management</h2>
            <p className="contact" style={{ marginTop: "8px", fontSize: "12px", color: "var(--muted-foreground)" }}>
              Search every Lumina account, inspect customer and business context, and suspend or restore access without leaving the console.
            </p>
          </div>
        </div>
      </section>

      <div className="section-title">
        <div>
          <h3>Directory snapshot</h3>
          <p>Role breakdown for the accounts in view</p>
        </div>
        <span className="range">
          Page {meta.page} of {Math.max(meta.totalPages, 1)}
        </span>
      </div>
      <section className="stats" aria-label="User statistics">
        <AdminStatCard
          icon={UserRound}
          label="Customers"
          value={showSkeleton ? "—" : formatUserCount(roleCounts.customers)}
          foot="Customer accounts on this page"
        />
        <AdminStatCard
          icon={Store}
          label="Businesses"
          value={showSkeleton ? "—" : formatUserCount(roleCounts.businesses)}
          foot="Partner accounts on this page"
          tone="sky"
        />
        <AdminStatCard
          icon={ShieldCheck}
          label="Administrators"
          value={showSkeleton ? "—" : formatUserCount(roleCounts.admins)}
          foot="Admin accounts on this page"
        />
        <AdminStatCard
          icon={X}
          label="Suspended"
          value={showSkeleton ? "—" : formatUserCount(suspendedOnPage)}
          foot="Inactive accounts on this page"
          tone="red"
        />
      </section>

      {/* Filters */}
      <section className="panel" aria-label="Account filters">
        <div className="panel-head">
          <div>
            <h3>Filters</h3>
            <p>Search, role, and sort options</p>
          </div>
        </div>
        <div className="p-4 space-y-4" style={{ background: "var(--surface-raised)" }}>
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="relative min-w-0 flex-1 xl:max-w-md">
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or email…"
                aria-label="Search accounts by name or email"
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
              <div role="group" aria-label="Filter accounts by role" className="flex flex-wrap items-center gap-1.5">
                {roleFilters.map((filter) => {
                  const Icon = filter.icon;
                  const active = role === filter.value;

                  return (
                    <button
                      key={filter.value || "all"}
                      type="button"
                      onClick={() => {
                        setRole(filter.value);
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

              <div className="relative">
                <ChevronRight
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 rotate-90 text-muted-foreground dark:text-sky-400/60"
                />
                <select
                  value={sortValue}
                  onChange={(event) => {
                    setSortValue(event.target.value as SortValue);
                    setPage(1);
                  }}
                  aria-label="Sort accounts"
                  className="h-9 w-full appearance-none rounded-2xl border border-border/70 bg-surface-raised/60 pl-8 pr-8 text-caption font-medium text-foreground outline-none transition-[border-color,box-shadow] focus:border-primary/60 focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/[0.04] dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15 sm:w-auto"
                >
                  {Object.entries(sortConfig).map(([value, option]) => (
                    <option key={value} value={value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Error Banner */}
      {state === "error" && users.length > 0 && (
        <section className="panel" style={{ borderColor: "var(--color-amber-300)", background: "var(--color-amber-50)" }}>
          <div className="p-4 flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:text-amber-300">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <path d="M12 9v4M12 17h.01" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <div>
              <p className="font-medium text-foreground">Account directory unavailable</p>
              <p className="text-caption text-muted-foreground mt-1">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => void load()}
              className="btn ml-auto"
              style={{ padding: "8px 12px" }}
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              Try again
            </button>
          </div>
        </section>
      )}

      {/* Users Table */}
      <section aria-label="Accounts" aria-busy={state === "loading"} className="panel">
        <div className="panel-head">
          <div className="flex items-center gap-2">
            <h3>Accounts</h3>
            {isUpdating && (
              <Loader2 aria-hidden="true" className="size-3.5 animate-spin text-primary dark:text-sea-300" />
            )}
          </div>
          <div className="flex items-center gap-2">
            <p className="text-caption text-muted-foreground dark:text-sky-300/70 hidden sm:block" aria-live="polite">
              {showSkeleton
                ? "Loading accounts…"
                : state === "error" && users.length === 0
                ? "Directory unavailable"
                : meta.total === 0
                ? "No accounts found"
                : `Showing ${start}–${end} of ${formatUserCount(meta.total)}`}
            </p>
          </div>
        </div>

        {showSkeleton ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-24 animate-pulse rounded-xl border border-border bg-muted/50 dark:bg-white/[0.055]" />
            ))}
          </div>
        ) : state === "error" && users.length === 0 ? (
          <div className="grid min-h-[18rem] place-items-center px-6 py-12 text-center">
            <div className="max-w-sm">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-primary/20 bg-primary/10 text-primary dark:border-sea-300/20 dark:bg-sea-400/10 dark:text-sea-200">
                <Users aria-hidden="true" className="size-5" />
              </span>
              <h3 className="mt-4 font-display text-title font-semibold text-foreground">Account directory unavailable</h3>
              <p className="mt-1.5 text-body-sm text-muted-foreground dark:text-sky-300/70">{error}</p>
              <button type="button" onClick={() => void load()} className="btn mt-4" style={{ padding: "8px 12px" }}>
                <RefreshCw aria-hidden="true" className="size-4" />
                Try again
              </button>
            </div>
          </div>
        ) : users.length === 0 ? (
          <div className="grid min-h-[18rem] place-items-center px-6 py-12 text-center">
            <div className="max-w-sm">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-primary/20 bg-primary/10 text-primary dark:border-sea-300/20 dark:bg-sea-400/10 dark:text-sea-200">
                <Users aria-hidden="true" className="size-5" />
              </span>
              <h3 className="mt-4 font-display text-title font-semibold text-foreground">
                {hasFilters ? "No matching accounts" : "No accounts yet"}
              </h3>
              <p className="mt-1.5 text-body-sm text-muted-foreground dark:text-sky-300/70">
                {hasFilters
                  ? "Try a different name, email, or role filter. Your search is applied across the whole directory."
                  : "Customer and business accounts will appear here as soon as they register."}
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
                    <th>Account</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Last sign-in</th>
                    <th style={{ width: "160px" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const isSelf = user.id === currentUserId;
                    const RoleIcon =
                      user.role === "CUSTOMER" ? UserRound : user.role === "BUSINESS" ? Store : ShieldCheck;
                    const roleIconColor =
                      user.role === "CUSTOMER"
                        ? "text-sky-600 dark:text-sky-300"
                        : user.role === "BUSINESS"
                        ? "text-amber-600 dark:text-amber-300"
                        : "text-sea-600 dark:text-sea-300";

                    return (
                      <tr key={user.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className={cn(
                                "grid shrink-0 place-items-center rounded-xl border border-white/50 bg-gradient-to-br font-display font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] dark:border-white/10 size-10 text-sm",
                                user.role === "CUSTOMER" &&
                                  "from-sky-500/25 via-sea-400/15 to-transparent text-sky-800 dark:from-sky-400/25 dark:via-sea-400/10 dark:text-sky-100",
                                user.role === "BUSINESS" &&
                                  "from-amber-400/30 via-amber-300/10 to-transparent text-amber-800 dark:from-amber-300/25 dark:via-amber-300/10 dark:text-amber-100",
                                user.role === "ADMIN" &&
                                  "from-sea-500/30 via-sky-400/15 to-transparent text-sea-800 dark:from-sea-300/30 dark:via-sky-400/10 dark:text-sea-100"
                              )}
                            >
                              {getUserInitials(user)}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="truncate text-body font-medium text-foreground">{getUserName(user)}</p>
                                {user.emailVerified && (
                                  <CheckCircle2 aria-label="Email verified" className="size-4 shrink-0 text-success" />
                                )}
                                {isSelf && (
                                  <span className="rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-[0.55rem] font-medium uppercase tracking-[0.1em] text-primary dark:border-sea-300/20 dark:bg-sea-400/10 dark:text-sea-200">
                                    You
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 truncate text-caption text-muted-foreground dark:text-sky-300/70">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="flex items-center gap-1.5 text-caption text-muted-foreground dark:text-sky-300/70">
                            <RoleIcon aria-hidden="true" className={cn("size-3.5", roleIconColor)} />
                            <span className="font-medium text-foreground/90 dark:text-paper/90">{getUserRoleLabel(user.role)}</span>
                          </div>
                        </td>
                        <td><StatusBadge isActive={user.isActive} /></td>
                        <td className="text-caption text-muted-foreground dark:text-sky-300/70">{formatUserDate(user.createdAt)}</td>
                        <td className="text-caption text-muted-foreground dark:text-sky-300/70" title={formatUserDateTime(user.lastLoginAt)}>{formatUserRelativeTime(user.lastLoginAt)}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                openStatusDialog(user);
                              }}
                              disabled={isSelf}
                              title={
                                isSelf
                                  ? "You cannot change your own account status"
                                  : user.isActive
                                  ? `Suspend ${getUserName(user)}`
                                  : `Restore ${getUserName(user)}`
                              }
                              className={cn(
                                "shrink-0 inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-caption font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:cursor-not-allowed disabled:opacity-40 dark:focus-visible:ring-sea-300/60",
                                user.isActive
                                  ? "border-red-500/20 text-red-700 hover:border-red-500/35 hover:bg-red-500/10 dark:border-red-300/20 dark:text-red-200 dark:hover:border-red-300/35 dark:hover:bg-red-400/10"
                                  : "border-green-700/25 text-success hover:border-green-700/40 hover:bg-green-700/10 dark:border-green-300/20 dark:hover:border-green-300/35 dark:hover:bg-green-300/10"
                              )}
                            >
                              {user.isActive ? "Suspend" : "Restore"}
                            </button>
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                openEditDialog(user);
                              }}
                              disabled={isSelf}
                              title={isSelf ? "You cannot edit your own account" : `Edit ${getUserName(user)}`}
                              className="shrink-0 inline-flex h-8 items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 text-caption font-medium text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:cursor-not-allowed disabled:opacity-40 hover:border-primary/35 hover:bg-primary/20 dark:border-sea-300/20 dark:bg-sea-400/10 dark:text-sea-200 dark:hover:border-sea-300/35 dark:hover:bg-sea-400/20"
                            >
                              Edit
                            </button>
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
              itemLabel="accounts"
              onPageChange={setPage}
            />
          </div>
        )}

        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-label text-muted-foreground dark:text-sky-400/60 mt-3">
          <span>Source: <code className="font-mono">GET /api/v1/admin/users</code></span>
          <span aria-hidden="true">·</span>
          <span>Search, role, sort, and pagination are server-backed</span>
        </p>
      </section>

      <UserStatusDialog
        open={Boolean(statusTarget)}
        action={statusTarget?.action ?? "deactivate"}
        displayName={statusTarget ? getUserName(statusTarget.user) : ""}
        email={statusTarget?.user.email ?? ""}
        role={statusTarget?.user.role ?? "CUSTOMER"}
        pending={statusPending}
        onCancel={() => {
          if (!statusPending) setStatusTarget(null);
        }}
        onConfirm={(reason) => void confirmStatus(reason)}
      />

      <UserDetailDialog
        open={Boolean(detailUserId)}
        userId={detailUserId || ""}
        onClose={() => setDetailUserId(null)}
      />

      <CreateUserDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateUser}
      />

      <EditUserDialog
        open={Boolean(editUserId)}
        userId={editUserId || ""}
        user={editUserData}
        loading={editUserLoading}
        onClose={() => {
          setEditUserId(null);
          setEditUserData(null);
        }}
        onSubmit={handleUpdateUser}
      />
    </div>
  );
}