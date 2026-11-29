"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  CalendarDays,
  CheckCheck,
  ChevronRight,
  FileText,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/brand/BrandMark";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { buttonClass } from "@/components/ui/button";
import { GlassCard, glassCardClass } from "@/components/ui/glass-card";
import {
  ApiError,
  listAdminUnreadNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
  type AdminNotification,
} from "@/lib/api";
import { clearSession, getSession } from "@/lib/auth";
import { cn, dicebearAvatarUrl } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: typeof Home;
  group: "operations" | "governance";
};

const navItems: NavItem[] = [
  { href: "/admin", label: "Overview", icon: Home, group: "operations" },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarDays, group: "operations" },
  { href: "/admin/businesses", label: "Businesses", icon: Store, group: "operations" },
  { href: "/admin/users", label: "Customers", icon: Users, group: "operations" },
  { href: "/admin/reviews", label: "Reviews", icon: Star, group: "governance" },
  { href: "/admin/reports", label: "Analytics", icon: FileText, group: "governance" },
  { href: "/admin/activity", label: "Activity", icon: Activity, group: "governance" },
  { href: "/admin/audit", label: "Audit trail", icon: ShieldCheck, group: "governance" },
];

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/admin") {
    return pathname === "/admin";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function formatNotificationTime(value?: string): string {
  if (!value) return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [notificationsLoaded, setNotificationsLoaded] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [search, setSearch] = useState("");
  const [sessionReady, setSessionReady] = useState(false);

  const user = useMemo(() => (sessionReady ? getSession()?.user ?? null : null), [sessionReady]);

  const activeNav = useMemo(() => {
    if (pathname.startsWith("/admin/settings")) {
      return { label: "Settings" };
    }
    return navItems.find((item) => isRouteActive(pathname, item.href)) ?? navItems[0];
  }, [pathname]);

  useEffect(() => {
    const session = getSession();
    if (!session?.accessToken) {
      clearSession();
      router.replace(`/login?next=${encodeURIComponent(pathname || "/admin")}`);
      return;
    }
    if (session.user?.role && session.user.role !== "ADMIN") {
      clearSession();
      router.replace("/login?reason=admin-required");
      return;
    }
    setSessionReady(true);
  }, [pathname, router]);

  const loadNotifications = useCallback(async () => {
    setNotificationsLoaded(false);
    try {
      const response = await listAdminUnreadNotifications();
      setNotifications(response.data ?? []);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        clearSession();
        router.replace("/login?reason=expired");
      }
    } finally {
      setNotificationsLoaded(true);
    }
  }, [router]);

  useEffect(() => {
    if (!sessionReady) return;
    void loadNotifications();
  }, [loadNotifications, sessionReady]);

  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
    setNotificationsOpen(false);
    setSearchFocused(false);
  }, [pathname]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      } else if (event.key === "Escape") {
        setMenuOpen(false);
        setProfileOpen(false);
        setNotificationsOpen(false);
        setSearchFocused(false);
      }
    }

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (notificationRef.current && !notificationRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  async function handleMarkNotification(id: string) {
    const remaining = notifications.filter((item) => item.id !== id);
    setNotifications(remaining);
    if (remaining.length === 0) setNotificationsOpen(false);
    try {
      await markAdminNotificationRead(id);
    } catch {
      void loadNotifications();
    }
  }

  async function handleMarkAllRead() {
    if (notifications.length === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await markAllAdminNotificationsRead();
      setNotifications([]);
      setNotificationsOpen(false);
      toast.success("All notifications marked as read.");
    } catch {
      toast.error("Could not update notifications.");
      void loadNotifications();
    } finally {
      setMarkingAll(false);
    }
  }

  function handleSearchNavigate(baseHref: string) {
    const trimmed = search.trim();
    const url = trimmed ? `${baseHref}?search=${encodeURIComponent(trimmed)}` : baseHref;
    setSearchFocused(false);
    router.push(url);
  }

  function handleSearchSubmit(event: React.FormEvent) {
    event.preventDefault();
    const target =
      pathname.startsWith("/admin/users")
        ? "/admin/users"
        : pathname.startsWith("/admin/bookings")
          ? "/admin/bookings"
          : "/admin/businesses";
    handleSearchNavigate(target);
  }

  function handleSignOut() {
    clearSession();
    toast.success("Signed out of Lumina Admin.");
    router.replace("/login");
  }

  const displayName = user?.name || user?.email?.split("@")[0] || "Admin";
  const avatarSrc = dicebearAvatarUrl(user?.email || user?.name || user?.id || displayName);
  const operationsNav = navItems.filter((item) => item.group === "operations");
  const governanceNav = navItems.filter((item) => item.group === "governance");

  if (!sessionReady) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -left-40 top-1/4 size-[30rem] rounded-full bg-sea-300/35 blur-3xl dark:bg-sea-500/10" />
          <div className="absolute -right-40 bottom-0 size-[28rem] rounded-full bg-sky-300/30 blur-3xl dark:bg-sky-400/10" />
        </div>
        <GlassCard className="flex w-full max-w-sm flex-col items-center gap-4 p-8 text-center">
          <BrandMark />
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
              Security check
            </p>
            <h1 className="font-display text-2xl font-normal tracking-tight">
              Verifying admin session...
            </h1>
          </div>
          <div className="h-1.5 w-36 overflow-hidden rounded-full bg-[var(--muted)]">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-sea-500 to-sky-400" />
          </div>
        </GlassCard>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-6">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <BrandMark />
            <p className="mt-1 pl-[46px] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
              Main workspace
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-raised)]/80 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-sea-600 dark:text-sea-400">
            <Sparkles className="size-2.5" />
            Admin
          </span>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className="inline-flex size-8 items-center justify-center rounded-full border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="size-4" />
          </button>
        </div>

        <nav className="space-y-5" aria-label="Admin navigation">
          <div className="space-y-1">
            <p className="px-3 pb-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
              Operations
            </p>
            {operationsNav.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all",
                    active
                      ? "bg-gradient-to-r from-sea-500 to-sky-500 text-white shadow-[0_12px_26px_-12px_rgba(14,180,243,0.75)]"
                      : "text-[var(--muted-foreground)] hover:bg-[var(--surface-raised)]/75 hover:text-[var(--foreground)]"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={cn(
                        "size-4 transition-transform group-hover:scale-105",
                        active ? "text-white" : "text-[var(--muted-foreground)] group-hover:text-sea-500"
                      )}
                    />
                    <span>{item.label}</span>
                  </span>
                  {active && <ChevronRight className="size-3.5 text-white/80" />}
                </Link>
              );
            })}
          </div>

          <div className="space-y-1">
            <p className="px-3 pb-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
              System
            </p>
            {governanceNav.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all",
                    active
                      ? "bg-gradient-to-r from-sea-500 to-sky-500 text-white shadow-[0_12px_26px_-12px_rgba(14,180,243,0.75)]"
                      : "text-[var(--muted-foreground)] hover:bg-[var(--surface-raised)]/75 hover:text-[var(--foreground)]"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={cn(
                        "size-4 transition-transform group-hover:scale-105",
                        active ? "text-white" : "text-[var(--muted-foreground)] group-hover:text-sea-500"
                      )}
                    />
                    <span>{item.label}</span>
                  </span>
                  {active && <ChevronRight className="size-3.5 text-white/80" />}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      <div className="space-y-3 border-t border-[var(--border)] pt-4">
        <div className="space-y-1">
          <Link
            href="/admin/settings"
            aria-current={pathname.startsWith("/admin/settings") ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-3.5 py-2 text-sm font-medium transition-colors",
              pathname.startsWith("/admin/settings")
                ? "bg-gradient-to-r from-sea-500 to-sky-500 text-white shadow-[0_10px_22px_-12px_rgba(14,180,243,0.7)]"
                : "text-[var(--muted-foreground)] hover:bg-[var(--surface-raised)]/75 hover:text-[var(--foreground)]"
            )}
          >
            <Settings className="size-4" />
            <span>Settings</span>
          </Link>
          <button
            type="button"
            onClick={() =>
              toast.info("Need help? Press Ctrl+K (or Cmd+K) to search the admin workspace.")
            }
            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2 text-left text-sm font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--surface-raised)]/75 hover:text-[var(--foreground)]"
          >
            <HelpCircle className="size-4" />
            <span>Help &amp; support</span>
          </button>
        </div>

        <Link
          href="/admin/settings"
          className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)]/70 p-2.5 transition-all hover:border-sea-400/50"
        >
          <img
            src={avatarSrc}
            alt={displayName}
            className="size-9 shrink-0 rounded-full object-cover ring-2 ring-sea-400/30"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[var(--foreground)]">{displayName}</p>
            <p className="truncate font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted-foreground)]">
              {user?.role || "ADMIN"}
            </p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-[var(--muted-foreground)]" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[var(--background)] text-[var(--foreground)]">
      {/* Ambient Sea & Sky glow layer matching landing & login pages */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -left-44 top-20 size-[32rem] rounded-full bg-sea-300/25 blur-3xl dark:bg-sea-500/10" />
        <div className="absolute -right-40 top-10 size-[28rem] rounded-full bg-sky-300/25 blur-3xl dark:bg-sky-400/10" />
        <div className="absolute -bottom-36 left-1/3 size-[26rem] rounded-full bg-sea-200/20 blur-3xl dark:bg-sea-600/10" />
      </div>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close menu backdrop"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 bg-sea-950/45 backdrop-blur-sm"
          />
          <aside className="relative z-10 m-3 flex w-[280px] max-w-[85vw] flex-col rounded-[1.75rem] border border-[var(--stage-border)] bg-[var(--surface-raised)]/95 p-4 shadow-[var(--shadow-lg)] backdrop-blur-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="mx-auto flex max-w-[1460px] gap-5 px-3 py-3 sm:px-5 sm:py-4 lg:gap-6 lg:px-6 lg:py-5">
        {/* Desktop frosted sidebar */}
        <aside className="hidden lg:block lg:w-[258px] lg:shrink-0">
          <div className="sticky top-5 h-[calc(100vh-2.5rem)]">
            <GlassCard className="h-full overflow-y-auto rounded-[1.75rem] p-4">
              {sidebarContent}
            </GlassCard>
          </div>
        </aside>

        {/* Main workspace column */}
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          {/* Sticky glassmorphic topbar */}
          <header
            className={glassCardClass(
              "sticky top-3 z-30 flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] px-3.5 py-2.5 sm:px-5"
            )}
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="inline-flex size-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-raised)]/80 text-[var(--foreground)] transition-colors hover:border-sea-400/60 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="size-4" />
              </button>

              <div className="flex items-center gap-2.5">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-sky-500" />
                </span>
                <div className="flex items-center gap-1.5 text-sm">
                  <Link
                    href="/admin"
                    className="hidden font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)] sm:inline"
                  >
                    Workspace
                  </Link>
                  <span className="hidden text-[var(--muted-foreground)] sm:inline">/</span>
                  <span className="font-medium text-[var(--foreground)]">{activeNav.label}</span>
                </div>
              </div>
            </div>

            {/* Search bar with quick destination picker */}
            <div className="relative order-3 w-full md:order-none md:w-auto md:min-w-[290px] lg:min-w-[340px]">
              <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3.5 size-4 text-[var(--muted-foreground)]" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={search}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search anything"
                  aria-label="Search admin records"
                  className="h-9 w-full rounded-full border border-[var(--border)] bg-[var(--surface)]/80 pl-9 pr-14 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:border-sea-400 focus:outline-none focus:ring-2 focus:ring-sea-400/20"
                />
                <kbd className="pointer-events-none absolute right-2.5 hidden rounded-full border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted-foreground)] sm:inline-block">
                  Ctrl K
                </kbd>
              </form>

              {searchFocused && (
                <div
                  className={glassCardClass(
                    "absolute left-0 right-0 top-[calc(100%+8px)] z-40 rounded-2xl p-2 shadow-[var(--shadow-lg)]"
                  )}
                >
                  <p className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
                    {search.trim() ? `Search "${search.trim()}" in` : "Quick jump"}
                  </p>
                  <div className="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-3">
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSearchNavigate("/admin/businesses")}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-sea-500/10"
                    >
                      <Store className="size-3.5 text-sea-500" />
                      <span>Businesses</span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSearchNavigate("/admin/users")}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-sea-500/10"
                    >
                      <Users className="size-3.5 text-sea-500" />
                      <span>Customers</span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSearchNavigate("/admin/bookings")}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-sea-500/10"
                    >
                      <CalendarDays className="size-3.5 text-sea-500" />
                      <span>Bookings</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right utilities */}
            <div className="flex items-center gap-2">
              <ThemeToggle />

              {/* Notifications popover */}
              <div ref={notificationRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    if (!notificationsLoaded) return;
                    if (notifications.length === 0) {
                      setNotificationsOpen(false);
                      toast.info("You're all caught up — no unread notifications.");
                      return;
                    }
                    setNotificationsOpen((open) => !open);
                  }}
                  aria-label="Admin notifications"
                  className="relative inline-flex size-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-raised)]/80 text-[var(--foreground)] transition-colors hover:border-sea-400/60"
                >
                  <Bell className="size-4" />
                  {notifications.length > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-gradient-to-r from-sea-500 to-sky-500 px-1 font-mono text-[10px] font-semibold text-white">
                      {notifications.length > 9 ? "9+" : notifications.length}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div
                    className={glassCardClass(
                      "absolute right-0 top-[calc(100%+10px)] z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl p-3.5 shadow-[var(--shadow-lg)]"
                    )}
                  >
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
                          Inbox
                        </p>
                        <p className="text-sm font-semibold">
                          Unread notifications ({notifications.length})
                        </p>
                      </div>
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          disabled={markingAll}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-sea-600 transition-colors hover:bg-sea-500/10 dark:text-sea-400"
                        >
                          <CheckCheck className="size-3.5" />
                          <span>{markingAll ? "Clearing..." : "Clear all"}</span>
                        </button>
                      )}
                    </div>

                    <div className="mt-2.5 max-h-72 space-y-1.5 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[var(--border)] px-3 py-6 text-center">
                          <p className="text-sm font-medium">All caught up</p>
                          <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                            No unread operational alerts right now.
                          </p>
                        </div>
                      ) : (
                        notifications.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => void handleMarkNotification(item.id)}
                            className="w-full rounded-xl border border-transparent bg-[var(--surface)]/70 p-2.5 text-left transition-all hover:border-sea-400/40 hover:bg-[var(--surface-raised)]"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-[var(--foreground)]">
                                {item.title}
                              </p>
                              <span className="shrink-0 font-mono text-[10px] text-[var(--muted-foreground)]">
                                {formatNotificationTime(item.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs text-[var(--muted-foreground)]">
                              {item.body}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile menu */}
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((open) => !open);
                    setNotificationsOpen(false);
                  }}
                  aria-label="Open admin profile menu"
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-raised)]/80 py-1 pl-1 pr-2.5 text-sm transition-colors hover:border-sea-400/60"
                >
                  <img
                    src={avatarSrc}
                    alt={displayName}
                    className="size-7 rounded-full object-cover"
                  />
                  <span className="hidden max-w-[110px] truncate text-xs font-medium sm:inline">
                    {displayName}
                  </span>
                </button>

                {profileOpen && (
                  <div
                    className={glassCardClass(
                      "absolute right-0 top-[calc(100%+10px)] z-50 w-60 rounded-2xl p-2 shadow-[var(--shadow-lg)]"
                    )}
                  >
                    <div className="border-b border-[var(--border)] px-3 py-2.5">
                      <p className="truncate text-sm font-semibold">{displayName}</p>
                      <p className="truncate text-xs text-[var(--muted-foreground)]">
                        {user?.email || "admin@lumina.app"}
                      </p>
                    </div>
                    <div className="mt-1.5 space-y-1">
                      <Link
                        href="/admin/settings"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[var(--foreground)] transition-colors hover:bg-[var(--surface)]"
                      >
                        <Settings className="size-4 text-sea-500" />
                        <span>Account settings</span>
                      </Link>
                      <Link
                        href="/"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[var(--foreground)] transition-colors hover:bg-[var(--surface)]"
                      >
                        <Sparkles className="size-4 text-sea-500" />
                        <span>Public landing page</span>
                      </Link>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className={cn(
                          buttonClass({ variant: "ghost", size: "sm" }),
                          "w-full justify-start rounded-xl px-3 text-red-600 hover:bg-red-500/10 hover:text-red-600 dark:text-red-400"
                        )}
                      >
                        <LogOut className="size-4" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="min-w-0 flex-1 pb-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
