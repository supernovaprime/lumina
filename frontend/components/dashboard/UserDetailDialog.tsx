"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  Calendar,
  Car,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  Store,
  UserRound,
  UserX,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { buttonClass } from "@/components/ui/button";
import { glassCardClass } from "@/components/ui/glass-card";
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
import { getAdminUser, type AdminUserDetail } from "@/lib/api";
import { cn } from "@/lib/utils";

export function UserDetailDialog({
  open,
  userId,
  onClose,
}: {
  open: boolean;
  userId: string;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const [user, setUser] = useState<AdminUserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    const loadUser = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await getAdminUser(userId);
        setUser(result.data);
      } catch (err) {
        setError("Couldn't load user details.");
        toast.error("Failed to load user", {
          description: err instanceof Error ? err.message : "Please try again.",
        });
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [open, userId]);

  useEffect(() => {
    if (!open) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) return;

      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        "button:not([disabled]), textarea:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex='-1'])"
      );

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    const timer = window.setTimeout(() => {
      panelRef.current
        ?.querySelector<HTMLElement>("[data-autofocus]")
        ?.focus();
    }, 0);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(timer);
      previousFocus?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <motion.div
      className="fixed inset-0 z-[80] grid place-items-center p-4"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduceMotion ? 0 : 0.18 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-detail-dialog-title"
        className={cn(
          "relative w-full max-w-3xl rounded-[1.5rem] overflow-hidden shadow-[0_40px_110px_-40px_rgba(0,0,0,0.65)]",
          "bg-white dark:bg-sea-900",
          "border border-sea-200/50 dark:border-sea-700/50"
        )}
        initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close user details"
          className="absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sea-500/60 dark:hover:bg-white/10 dark:hover:text-paper dark:focus-visible:ring-sea-300/60"
        >
          <X aria-hidden="true" className="size-4.5" />
        </button>

        {loading ? (
          <div className="flex min-h-[20rem] items-center justify-center">
            <Loader2 aria-hidden="true" className="size-8 animate-spin text-sea-600 dark:text-sea-300" />
          </div>
        ) : error ? (
          <div className="flex min-h-[20rem] flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="grid size-12 place-items-center rounded-2xl border border-amber-500/25 bg-amber-500/10 text-amber-700 dark:border-amber-300/25 dark:bg-amber-300/10 dark:text-amber-200">
              <AlertTriangle aria-hidden="true" className="size-5" />
            </span>
            <h3 className="font-display text-title font-semibold text-foreground">
              Couldn't load details
            </h3>
            <p className="text-body-sm text-muted-foreground dark:text-sky-300/70">
              {error}
            </p>
            <button
              type="button"
              onClick={onClose}
              className={buttonClass({ variant: "outline", size: "sm" })}
            >
              Close
            </button>
          </div>
        ) : user ? (
          <div className="p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <span
                aria-hidden="true"
                className={cn(
                  "grid shrink-0 place-items-center rounded-2xl border border-white/50 bg-gradient-to-br font-display font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] dark:border-white/10",
                  user.role === "CUSTOMER" &&
                    "from-sky-500/25 via-sea-400/15 to-transparent text-sky-800 dark:from-sky-400/25 dark:via-sea-400/10 dark:text-sky-100 size-14 text-xl",
                  user.role === "BUSINESS" &&
                    "from-amber-400/30 via-amber-300/10 to-transparent text-amber-800 dark:from-amber-300/25 dark:via-amber-300/10 dark:text-amber-100 size-14 text-xl",
                  user.role === "ADMIN" &&
                    "from-sea-500/30 via-sky-400/15 to-transparent text-sea-800 dark:from-sea-300/30 dark:via-sky-400/10 dark:text-sea-100 size-14 text-xl"
                )}
              >
                {getUserInitials(user)}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="user-detail-dialog-title"
                    className="font-display text-h3 font-semibold text-foreground truncate"
                  >
                    {getUserName(user)}
                  </h2>
                  {user.emailVerified && (
                    <CheckCircle2
                      aria-label="Email verified"
                      className="size-4.5 shrink-0 text-success"
                    />
                  )}
                  {user.role === "ADMIN" && (
                    <ShieldCheck
                      aria-label="Administrator"
                      className="size-4.5 shrink-0 text-sea-600 dark:text-sea-300"
                    />
                  )}
                </div>
                <p className="mt-1 truncate text-body-sm text-muted-foreground dark:text-sky-300/70">
                  {user.email}
                </p>
                <p className="mt-0.5 text-caption text-muted-foreground dark:text-sky-400/65">
                  {roleDescriptions[user.role]}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-2.5 py-0.5 text-caption font-medium",
                    user.role === "CUSTOMER" &&
                      "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:border-sky-300/25 dark:bg-sky-400/10 dark:text-sky-200",
                    user.role === "BUSINESS" &&
                      "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:border-amber-300/25 dark:bg-amber-300/10 dark:text-amber-200",
                    user.role === "ADMIN" &&
                      "border-sea-500/25 bg-sea-500/10 text-sea-700 dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-200"
                  )}
                >
                  {getUserRoleLabel(user.role)}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.65rem] font-medium",
                    user.isActive
                      ? "border-green-700/25 bg-green-700/10 text-success dark:border-green-300/20 dark:bg-green-300/10"
                      : "border-red-500/25 bg-red-500/10 text-red-700 dark:border-red-300/25 dark:bg-red-400/10 dark:text-red-200"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-1.5 rounded-full",
                      user.isActive
                        ? "bg-green-700 dark:bg-green-300"
                        : "bg-red-600 dark:bg-red-300"
                    )}
                  />
                  {user.isActive ? "Active" : "Suspended"}
                </span>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className={cn(
                "rounded-xl p-4 border",
                "bg-sea-50/50 border-sea-200/50 dark:bg-sea-900/30 dark:border-sea-700/50"
              )}>
                <dt className="font-mono text-[0.58rem] font-medium uppercase tracking-[0.14em] text-muted-foreground dark:text-sky-400/60">
                  Account status
                </dt>
                <dd className="mt-1.5 flex items-center gap-2 text-body-sm font-medium text-foreground">
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      user.isActive ? "bg-green-600" : "bg-red-500"
                    )}
                  />
                  {user.isActive ? "Active" : "Suspended"}
                </dd>
              </div>

              <div className={cn(
                "rounded-xl p-4 border",
                "bg-sea-50/50 border-sea-200/50 dark:bg-sea-900/30 dark:border-sea-700/50"
              )}>
                <dt className="font-mono text-[0.58rem] font-medium uppercase tracking-[0.14em] text-muted-foreground dark:text-sky-400/60">
                  Email verified
                </dt>
                <dd className="mt-1.5 flex items-center gap-2 text-body-sm font-medium text-foreground">
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      user.emailVerified ? "bg-green-600" : "bg-amber-500"
                    )}
                  />
                  {user.emailVerified ? "Verified" : "Unverified"}
                </dd>
              </div>

              <div className={cn(
                "rounded-xl p-4 border",
                "bg-sea-50/50 border-sea-200/50 dark:bg-sea-900/30 dark:border-sea-700/50"
              )}>
                <dt className="font-mono text-[0.58rem] font-medium uppercase tracking-[0.14em] text-muted-foreground dark:text-sky-400/60">
                  Joined
                </dt>
                <dd className="mt-1.5 text-body-sm text-foreground">
                  {formatUserDate(user.createdAt)}
                </dd>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {user.customer && (
                <>
                  <div className={cn(
                    "rounded-xl p-4 border sm:col-span-2",
                    "bg-sky-50/50 border-sky-200/50 dark:bg-sky-900/30 dark:border-sky-700/50"
                  )}>
                    <dt className="font-mono text-[0.58rem] font-medium uppercase tracking-[0.14em] text-muted-foreground dark:text-sky-400/60">
                      Customer profile
                    </dt>
                    <dd className="mt-1.5 text-body-sm font-medium text-foreground">
                      {user.customer.firstName} {user.customer.lastName}
                    </dd>
                    {user.customer.phone && (
                      <dd className="mt-1.5 flex items-center gap-2 text-caption text-muted-foreground dark:text-sky-300/70">
                        <Phone aria-hidden="true" className="size-3.5" />
                        {user.customer.phone}
                      </dd>
                    )}
                  </div>

                  <div className={cn(
                    "rounded-xl p-4 border",
                    "bg-sea-50/50 border-sea-200/50 dark:bg-sea-900/30 dark:border-sea-700/50"
                  )}>
                    <dt className="font-mono text-[0.58rem] font-medium uppercase tracking-[0.14em] text-muted-foreground dark:text-sky-400/60">
                      Vehicles
                    </dt>
                    <dd className="mt-1.5 flex items-center gap-2 text-body-sm font-medium text-foreground">
                      <Car aria-hidden="true" className="size-4 text-sky-600 dark:text-sky-300" />
                      {formatUserCount(user.customer.vehicleCount)}
                    </dd>
                  </div>

                  <div className={cn(
                    "rounded-xl p-4 border",
                    "bg-sea-50/50 border-sea-200/50 dark:bg-sea-900/30 dark:border-sea-700/50"
                  )}>
                    <dt className="font-mono text-[0.58rem] font-medium uppercase tracking-[0.14em] text-muted-foreground dark:text-sky-400/60">
                      Bookings
                    </dt>
                    <dd className="mt-1.5 flex items-center gap-2 text-body-sm font-medium text-foreground">
                      <Calendar aria-hidden="true" className="size-4 text-sky-600 dark:text-sky-300" />
                      {formatUserCount(user.customer.bookingCount)}
                    </dd>
                  </div>
                </>
              )}

              {user.business && (
                <>
                  <div className={cn(
                    "rounded-xl p-4 border sm:col-span-2",
                    "bg-amber-50/50 border-amber-200/50 dark:bg-amber-900/30 dark:border-amber-700/50"
                  )}>
                    <dt className="font-mono text-[0.58rem] font-medium uppercase tracking-[0.14em] text-muted-foreground dark:text-sky-400/60">
                      Business profile
                    </dt>
                    <dd className="mt-1.5 text-body-sm font-medium text-foreground">
                      {user.business.name}
                    </dd>
                  </div>

                  <div className={cn(
                    "rounded-xl p-4 border",
                    "bg-sea-50/50 border-sea-200/50 dark:bg-sea-900/30 dark:border-sea-700/50"
                  )}>
                    <dt className="font-mono text-[0.58rem] font-medium uppercase tracking-[0.14em] text-muted-foreground dark:text-sky-400/60">
                      Services
                    </dt>
                    <dd className="mt-1.5 flex items-center gap-2 text-body-sm font-medium text-foreground">
                      <Star aria-hidden="true" className="size-4 text-amber-600 dark:text-amber-300" />
                      {formatUserCount(user.business.serviceCount)}
                    </dd>
                  </div>

                  <div className={cn(
                    "rounded-xl p-4 border",
                    "bg-sea-50/50 border-sea-200/50 dark:bg-sea-900/30 dark:border-sea-700/50"
                  )}>
                    <dt className="font-mono text-[0.58rem] font-medium uppercase tracking-[0.14em] text-muted-foreground dark:text-sky-400/60">
                      Bookings
                    </dt>
                    <dd className="mt-1.5 flex items-center gap-2 text-body-sm font-medium text-foreground">
                      <Calendar aria-hidden="true" className="size-4 text-amber-600 dark:text-amber-300" />
                      {formatUserCount(user.business.bookingCount)}
                    </dd>
                  </div>
                </>
              )}

              {(!user.customer && !user.business) && (
                <div className={cn(
                  "rounded-xl p-4 border sm:col-span-3",
                  "bg-sea-50/50 border-sea-200/50 dark:bg-sea-900/30 dark:border-sea-700/50"
                )}>
                  <dt className="font-mono text-[0.58rem] font-medium uppercase tracking-[0.14em] text-muted-foreground dark:text-sky-400/60">
                    Profile
                  </dt>
                  <dd className="mt-1.5 text-body-sm text-muted-foreground dark:text-sky-300/70">
                    No linked customer or business profile
                  </dd>
                </div>
              )}
            </div>

            {(user.customer?.vehicles && user.customer.vehicles.length > 0) && (
              <div className="mt-6">
                <h3 className="font-display text-title font-semibold text-foreground">
                  Vehicles
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {user.customer.vehicles.map((vehicle) => (
                    <div
                      key={vehicle.id}
                      className={cn(
                        "rounded-xl p-4 border",
                        "bg-sea-50/50 border-sea-200/50 dark:bg-sea-900/30 dark:border-sea-700/50"
                      )}
                    >
                      <p className="font-medium text-foreground">
                        {vehicle.make} {vehicle.model}
                      </p>
                      <p className="mt-1 text-caption text-muted-foreground dark:text-sky-300/70">
                        {vehicle.year} · {vehicle.color || "—"} · {vehicle.licensePlate}
                      </p>
                      <p className="mt-1 text-caption text-muted-foreground dark:text-sky-400/60">
                        {vehicle.type} · {vehicle.size}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(user.customer?.recentBookings && user.customer.recentBookings.length > 0) && (
              <div className="mt-6">
                <h3 className="font-display text-title font-semibold text-foreground">
                  Recent bookings
                </h3>
                <div className="mt-3 space-y-2">
                  {user.customer.recentBookings.slice(0, 5).map((booking) => (
                    <div
                      key={booking.id}
                      className={cn(
                        "rounded-xl p-3 border flex items-center justify-between gap-3",
                        "bg-sea-50/50 border-sea-200/50 dark:bg-sea-900/30 dark:border-sea-700/50"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">
                          {booking.service?.name || "Service"}
                        </p>
                        <p className="text-caption text-muted-foreground dark:text-sky-300/70">
                          {booking.business?.name || "Business"} · {formatUserDate(booking.date)} ·{" "}
                          {booking.timeSlot}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 inline-flex items-center rounded-full border px-2 py-0.5 text-[0.6rem] font-medium uppercase tracking-[0.1em]",
                          booking.status === "COMPLETED"
                            ? "border-green-700/25 bg-green-700/10 text-success dark:border-green-300/20 dark:bg-green-300/10"
                            : booking.status === "CONFIRMED"
                            ? "border-sea-500/25 bg-sea-500/10 text-sea-700 dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-200"
                            : booking.status === "CANCELLED"
                            ? "border-red-500/25 bg-red-500/10 text-red-700 dark:border-red-300/25 dark:bg-red-400/10 dark:text-red-200"
                            : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:border-amber-300/25 dark:bg-amber-300/10 dark:text-amber-200"
                        )}
                      >
                        {booking.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(user.business?.services && user.business.services.length > 0) && (
              <div className="mt-6">
                <h3 className="font-display text-title font-semibold text-foreground">
                  Services
                </h3>
                <div className="mt-3 space-y-2">
                  {user.business.services.slice(0, 5).map((service) => (
                    <div
                      key={service.id}
                      className={cn(
                        "rounded-xl p-3 border flex items-center justify-between gap-3",
                        "bg-sea-50/50 border-sea-200/50 dark:bg-sea-900/30 dark:border-sea-700/50"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">
                          {service.name}
                        </p>
                        <p className="text-caption text-muted-foreground dark:text-sky-300/70">
                          {service.category} · {service.durationMinutes} min
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 inline-flex items-center rounded-full border px-2 py-0.5 text-[0.6rem] font-medium uppercase tracking-[0.1em]",
                          service.isActive
                            ? "border-green-700/25 bg-green-700/10 text-success dark:border-green-300/20 dark:bg-green-300/10"
                            : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:border-amber-300/25 dark:bg-amber-300/10 dark:text-amber-200"
                        )}
                      >
                        {service.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 rounded-xl border p-4 text-center">
              <p className="font-mono text-[0.58rem] font-medium uppercase tracking-[0.14em] text-muted-foreground dark:text-sky-400/60">
                Account ID
              </p>
              <p className="mt-1.5 font-mono text-caption text-foreground break-all">
                {user.id}
              </p>
            </div>
          </div>
        ) : null}
      </motion.div>
    </motion.div>
  );
}