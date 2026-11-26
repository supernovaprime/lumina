"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Bell, Check, Inbox, Loader2, X } from "lucide-react";

import { buttonClass } from "@/components/ui/button";
import { glassCardClass } from "@/components/ui/glass-card";
import type { AdminNotification } from "@/lib/api";

function formatNotificationDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function NotificationsDialog({
  open,
  notifications,
  loading,
  busy,
  onClose,
  onMarkRead,
  onMarkAllRead,
}: {
  open: boolean;
  notifications: AdminNotification[];
  loading: boolean;
  busy: boolean;
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);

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
        "button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex='-1'])",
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
  }, [onClose, open]);

  if (!open) return null;

  return (
    <motion.div
      className="fixed inset-0 z-[80] grid place-items-center bg-sea-950/55 p-4 backdrop-blur-sm"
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
        aria-labelledby="notifications-dialog-title"
        className={glassCardClass(
          "flex max-h-[min(36rem,calc(100vh-2rem))] w-full max-w-lg flex-col border-white/30 p-5 shadow-[0_40px_110px_-40px_rgba(0,0,0,0.65)] sm:p-6 dark:border-white/15",
        )}
        initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notifications"
          data-autofocus
          className="absolute right-3 top-3 grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sea-500/60 dark:hover:bg-white/10 dark:hover:text-paper dark:focus-visible:ring-sea-300/60"
        >
          <X aria-hidden="true" className="size-4" />
        </button>

        <div className="flex items-start gap-3 pr-10">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-sea-500/20 bg-sea-500/10 text-sea-700 dark:border-sea-300/20 dark:bg-sea-400/10 dark:text-sea-200">
            <Bell aria-hidden="true" className="size-[18px]" />
          </span>
          <div className="min-w-0">
            <h2
              id="notifications-dialog-title"
              className="font-display text-title font-semibold text-foreground"
            >
              Unread notifications
            </h2>
            <p className="mt-1 font-mono text-label uppercase tracking-[0.14em] text-muted-foreground">
              {notifications.length} unread
            </p>
          </div>
        </div>

        <div className="mt-5 min-h-0 flex-1 overflow-y-auto pr-1">
          {loading ? (
            <div className="grid place-items-center gap-3 py-12 text-muted-foreground">
              <Loader2 aria-hidden="true" className="size-5 animate-spin" />
              <p className="font-mono text-caption uppercase tracking-[0.14em]">
                Loading notifications
              </p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="grid place-items-center gap-3 py-12 text-center">
              <span className="grid size-12 place-items-center rounded-xl border border-sea-500/20 bg-sea-500/10 text-sea-700 dark:border-sea-300/20 dark:bg-sea-400/10 dark:text-sea-200">
                <Inbox aria-hidden="true" className="size-5" />
              </span>
              <p className="font-display text-body font-semibold text-foreground">
                You’re all caught up
              </p>
              <p className="text-caption text-muted-foreground">
                New unread notifications will appear here.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5" role="list">
              {notifications.map((notification) => (
                <li
                  key={notification.id}
                  className="rounded-[1rem] border border-sea-500/15 bg-sea-500/[0.06] p-3.5 dark:border-sea-300/15 dark:bg-sea-400/[0.06]"
                >
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-body-sm font-semibold text-foreground">
                        {notification.title}
                      </p>
                      <p className="mt-1 text-caption leading-relaxed text-muted-foreground">
                        {notification.body}
                      </p>
                      <p className="mt-2 font-mono text-[0.58rem] uppercase tracking-[0.14em] text-muted-foreground/80">
                        {formatNotificationDate(notification.createdAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onMarkRead(notification.id)}
                      aria-label={`Mark ${notification.title} as read`}
                      className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-sea-500/10 hover:text-sea-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sea-500/60 disabled:pointer-events-none disabled:opacity-50 dark:hover:text-sea-200"
                    >
                      <Check aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-sea-500/15 pt-4 dark:border-sea-300/15">
          <button
            type="button"
            onClick={onClose}
            className={buttonClass({ variant: "ghost", size: "sm" })}
          >
            Close
          </button>
          <button
            type="button"
            disabled={busy || notifications.length === 0}
            onClick={onMarkAllRead}
            className={buttonClass({ variant: "gradientOutline", size: "sm" })}
          >
            Mark all as read
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
