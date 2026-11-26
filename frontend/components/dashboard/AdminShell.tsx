"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronRight, X } from "lucide-react";
import { toast } from "sonner";

import { adminNavSections } from "@/components/dashboard/admin-nav";
import { LogoutConfirmDialog } from "@/components/dashboard/LogoutConfirmDialog";
import { NotificationsDialog } from "@/components/dashboard/NotificationsDialog";
import { AdminAvatar } from "@/components/dashboard/AdminAvatar";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { clearSession, getSession, type AuthSession } from "@/lib/auth";
import {
  ApiError,
  listAdminUnreadNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
  type AdminNotification,
} from "@/lib/api";
import { cn } from "@/lib/utils";

export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [checking, setChecking] = useState(true);
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsBusy, setNotificationsBusy] = useState(false);
  const [sessionTimeoutMinutes, setSessionTimeoutMinutes] = useState(30);

  useEffect(() => {
    const current = getSession();

    if (!current) {
      router.replace("/login");
      return;
    }

    if (current.user.role !== "ADMIN") {
      toast.error("Admin access required", {
        description: "That area is reserved for platform administrators.",
      });
      router.replace("/");
      return;
    }

    setSession(current);
    setChecking(false);
  }, [router]);

  const handleSignOut = useCallback(() => {
    clearSession();
    setConfirmingSignOut(false);
    toast.success("Signed out", {
      description: "You have been securely signed out of the admin console.",
    });
    router.replace("/login");
  }, [router]);

  useEffect(() => {
    const loadSessionTimeout = () => {
      try {
        const stored = window.localStorage.getItem("lumina.admin.preferences");
        const parsed = stored ? (JSON.parse(stored) as { sessionTimeout?: unknown }) : null;
        const timeout = parsed?.sessionTimeout;

        setSessionTimeoutMinutes(
          timeout === 15 || timeout === 30 || timeout === 60 ? timeout : 30
        );
      } catch {
        setSessionTimeoutMinutes(30);
      }
    };

    loadSessionTimeout();
    window.addEventListener("lumina:admin-preferences-updated", loadSessionTimeout);

    return () => {
      window.removeEventListener("lumina:admin-preferences-updated", loadSessionTimeout);
    };
  }, []);

  useEffect(() => {
    if (checking || !session) return;

    const activityEvents = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    let timeoutId: number | undefined;

    const resetTimer = () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);

      timeoutId = window.setTimeout(() => {
        clearSession();
        setSession(null);
        setConfirmingSignOut(false);
        toast.info("Session timed out", {
          description: `You were signed out after ${sessionTimeoutMinutes} minutes of inactivity.`,
        });
        router.replace("/login");
      }, sessionTimeoutMinutes * 60 * 1000);
    };

    activityEvents.forEach((eventName) => {
      window.addEventListener(eventName, resetTimer, { passive: true });
    });
    resetTimer();

    return () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      activityEvents.forEach((eventName) => {
        window.removeEventListener(eventName, resetTimer);
      });
    };
  }, [checking, session, sessionTimeoutMinutes, router]);

  const handleCancelSignOut = useCallback(() => {
    setConfirmingSignOut(false);
  }, []);

  const handleNotificationsClick = useCallback(async () => {
    setNotificationsLoading(true);

    try {
      const result = await listAdminUnreadNotifications();

      if (result.data.length === 0) {
        toast.info("No unread notifications", {
          description: "You’re all caught up.",
        });
        return;
      }

      setNotifications(result.data);
      setNotificationsOpen(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearSession();
        toast.error("Session expired", {
          description: "Please sign in again to view notifications.",
        });
        router.replace("/login");
        return;
      }

      toast.error("Unable to load notifications", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setNotificationsLoading(false);
    }
  }, [router]);

  const handleMarkNotificationRead = useCallback(async (id: string) => {
    setNotificationsBusy(true);

    try {
      await markAdminNotificationRead(id);
      setNotifications((current) => current.filter((item) => item.id !== id));
      toast.success("Notification marked as read");
    } catch (error) {
      toast.error("Unable to mark notification as read", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setNotificationsBusy(false);
    }
  }, []);

  const handleMarkAllNotificationsRead = useCallback(async () => {
    setNotificationsBusy(true);

    try {
      await markAllAdminNotificationsRead();
      setNotifications([]);
      toast.success("All notifications marked as read");
    } catch (error) {
      toast.error("Unable to mark all notifications as read", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setNotificationsBusy(false);
    }
  }, []);

  const isActive = (href: string) =>
    href === "/admin"
      ? pathname === "/admin"
      : pathname === href || pathname.startsWith(`${href}/`);

  const getInitials = (email: string) => {
    const [local] = email.split("@");
    const parts = local.split(/[._-]+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return local.slice(0, 2).toUpperCase();
  };

  if (checking) {
    return (
      <div className="grid min-h-[100vh] place-items-center bg-paper px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="grid size-12 place-items-center rounded-2xl border border-line/60 bg-white/70 text-sea-600 shadow-sm">
            <svg className="size-5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
              <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round">
                <animateTransform attributeName="transform" type="rotate" dur="1s" from="0 12 12" to="360 12 12" repeatCount="indefinite" />
              </path>
            </svg>
          </div>
          <p className="font-mono text-label uppercase tracking-[0.18em] text-muted">
            Verifying admin session
          </p>
        </div>
      </div>
    );
  }

  const email = session?.user.email ?? "administrator@lumina";
  const initials = getInitials(email);

  const activeSection = adminNavSections.find((section) =>
    section.items.some((item) => isActive(item.href))
  );
  const activeItem = activeSection?.items.find((item) => isActive(item.href));
  const crumbLabel =
    activeItem?.label ??
    (pathname === "/admin"
      ? "Dashboard"
      : pathname.split("/").pop()?.replace(/-/g, " ") || "Dashboard");

  return (
    <div className="admin-shell relative min-h-[100vh] overflow-x-clip bg-paper">
      {/* Mobile menu backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn("admin-sidebar", mobileMenuOpen && "is-open")}
        aria-label="Main navigation"
      >
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="sidebar-close"
          aria-label="Close menu"
        >
          <X aria-hidden="true" />
        </button>

        {/* Brand */}
        <div className="sidebar-brand">
          <span className="brand-mark">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 3 14.2 9.8 21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z" />
            </svg>
          </span>
          Lumina
        </div>

        {/* Navigation */}
        <nav>
          {adminNavSections.map((section) => (
            <div key={section.label}>
              <p className="nav-label">{section.label}</p>
              <div className="nav">
                {section.items.map((item) => {
                  const active = isActive(item.href);
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "nav-item",
                        active && "active"
                      )}
                    >
                      <Icon aria-hidden="true" />
                      <span className="min-w-0 truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom user */}
        <div className="sidebar-bottom">
          <div className="avatar-mini">{initials}</div>
          <div className="min-w-0">
            <div className="bottom-name truncate">{session?.user.name || "Administrator"}</div>
            <div className="bottom-role">Platform admin</div>
          </div>
          <span className="more ml-auto">•••</span>
        </div>
      </aside>

      {/* Main content */}
      <main className="admin-main">
        {/* Mobile topbar with menu button */}
        <header className="admin-topbar flex items-center justify-between lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="icon-btn"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M3 12h18M3 6h18M3 18h18" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div className="topbar-crumb">
            <span>{activeSection?.label ?? "Admin"}</span>
            <ChevronRight className="size-13" aria-hidden="true" />
            <strong>{crumbLabel}</strong>
          </div>
          <div className="topbar-actions">
            <ThemeToggle className="size-9" />
            <button
              type="button"
              aria-label="Notifications"
              aria-haspopup="dialog"
              onClick={() => {
                void handleNotificationsClick();
              }}
              disabled={notificationsLoading}
              className="icon-btn"
            >
              <Bell className="size-15" aria-hidden="true" />
            </button>
            <Link href="/admin/settings" aria-label="Account settings">
              <AdminAvatar email={email} size="sm" className="h-8 w-8" />
            </Link>
          </div>
        </header>

        {/* Desktop topbar */}
        <header className="admin-topbar hidden items-center justify-between lg:flex">
          <div className="topbar-crumb">
            <span>{activeSection?.label ?? "Admin"}</span>
            <ChevronRight className="size-13" aria-hidden="true" />
            <strong>{crumbLabel}</strong>
          </div>
          <div className="topbar-actions">
            <ThemeToggle className="size-9" />
            <button
              type="button"
              aria-label="Notifications"
              aria-haspopup="dialog"
              onClick={() => {
                void handleNotificationsClick();
              }}
              disabled={notificationsLoading}
              className="icon-btn"
            >
              <Bell className="size-15" aria-hidden="true" />
            </button>
            <span className="topbar-divider" aria-hidden="true" />
            <Link href="/admin/settings" aria-label="Account settings">
              <AdminAvatar email={email} size="sm" className="h-8 w-8" />
            </Link>
          </div>
        </header>

        {/* Content */}
        <div className="admin-content">
          <div className="min-w-0">{children}</div>
        </div>
      </main>

      <NotificationsDialog
        open={notificationsOpen}
        notifications={notifications}
        loading={notificationsLoading}
        busy={notificationsBusy}
        onClose={() => setNotificationsOpen(false)}
        onMarkRead={(id) => {
          void handleMarkNotificationRead(id);
        }}
        onMarkAllRead={() => {
          void handleMarkAllNotificationsRead();
        }}
      />

      <LogoutConfirmDialog
        open={confirmingSignOut}
        email={email}
        onCancel={handleCancelSignOut}
        onConfirm={handleSignOut}
      />
    </div>
  );
}