"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Star,
  X,
  type LucideIcon,
} from "lucide-react";

import { buttonClass } from "@/components/ui/button";
import { glassCardClass } from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";

export type ReviewAction = "hide" | "unhide";

type ActionMeta = {
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  icon: LucideIcon;
  iconTone: string;
  reasonLabel: string;
  reasonPlaceholder: string;
  reasonRequired: boolean;
  note: string;
  noteTone: string;
  destructive: boolean;
};

const actionMeta: Record<ReviewAction, ActionMeta> = {
  hide: {
    title: "Hide this review?",
    description:
      "Hiding removes the review from public view and excludes it from the business's average rating. The review is preserved for the audit trail.",
    confirmLabel: "Hide review",
    pendingLabel: "Hiding…",
    icon: EyeOff,
    iconTone:
      "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:border-amber-300/25 dark:bg-amber-400/10 dark:text-amber-200",
    reasonLabel: "Reason for hiding",
    reasonPlaceholder:
      "Explain why this review should be hidden (e.g., inappropriate content, spam, conflict of interest).",
    reasonRequired: true,
    note: "The business's rating and review count will be recomputed from visible reviews only. This action is logged in the audit trail.",
    noteTone:
      "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:border-amber-300/25 dark:bg-amber-400/10 dark:text-amber-200",
    destructive: true,
  },
  unhide: {
    title: "Restore this review?",
    description:
      "Restoring makes the review visible again and includes it in the business's average rating calculation.",
    confirmLabel: "Restore review",
    pendingLabel: "Restoring…",
    icon: Eye,
    iconTone:
      "border-green-500/25 bg-green-500/10 text-green-700 dark:border-green-300/25 dark:bg-green-400/10 dark:text-green-200",
    reasonLabel: "Restoration note",
    reasonPlaceholder: "Optional context for the audit trail.",
    reasonRequired: false,
    note: "The business's rating and review count will be recomputed to include this review. This action is logged in the audit trail.",
    noteTone:
      "border-green-500/25 bg-green-500/10 text-green-700 dark:border-green-300/25 dark:bg-green-400/10 dark:text-green-200",
    destructive: false,
  },
};

export function ReviewActionDialog({
  open,
  action,
  review,
  pending,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  action: ReviewAction;
  review: {
    id: string;
    rating: number;
    comment: string | null;
    customer: { firstName: string; lastName: string; user: { email: string } };
    business: { name: string };
    createdAt: string;
  } | null;
  pending: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}) {
  const reduceMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const pendingRef = useRef(pending);
  const cancelRef = useRef(onCancel);
  const [reason, setReason] = useState("");

  const meta = actionMeta[action];
  const Icon = meta.icon;
  const NoteIcon = meta.destructive ? AlertTriangle : ShieldCheck;
  const canConfirm =
    !pending && (!meta.reasonRequired || reason.trim().length > 0);

  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);

  useEffect(() => {
    cancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    if (!open) return;
    setReason("");
  }, [action, open]);

  useEffect(() => {
    if (!open) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (!pendingRef.current) cancelRef.current();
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
  }, [open]);

  if (!open || !review) return null;

  const ratingStars = "★".repeat(Math.floor(review.rating)) +
    (review.rating % 1 >= 0.5 ? "½" : "") +
    "☆".repeat(5 - Math.ceil(review.rating));

  return (
    <motion.div
      className="fixed inset-0 z-[80] grid place-items-center bg-sea-950/55 p-4 backdrop-blur-sm"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduceMotion ? 0 : 0.18 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) onCancel();
      }}
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-action-dialog-title"
        aria-describedby="review-action-dialog-description"
        className={glassCardClass(
          "w-full max-w-lg border-white/30 p-5 shadow-[0_40px_110px_-40px_rgba(0,0,0,0.65)] sm:p-6 dark:border-white/15"
        )}
        initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
      >
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          aria-label="Close review action dialog"
          className="absolute right-3 top-3 grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sea-500/60 disabled:opacity-50 dark:hover:bg-white/10 dark:hover:text-paper dark:focus-visible:ring-sea-300/60"
        >
          <X aria-hidden="true" className="size-4" />
        </button>

        <div className="flex items-start gap-3 pr-8">
          <span
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-xl border",
              meta.iconTone
            )}
          >
            <Icon aria-hidden="true" className="size-[18px]" />
          </span>

          <div className="min-w-0">
            <h2
              id="review-action-dialog-title"
              className="font-display text-title font-semibold text-foreground"
            >
              {meta.title}
            </h2>
            <p
              id="review-action-dialog-description"
              className="mt-1.5 text-body-sm text-muted-foreground dark:text-sky-300/75"
            >
              {meta.description}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-border/60 bg-surface-raised/55 p-3 dark:border-white/10 dark:bg-white/[0.035]">
          <div className="flex items-center gap-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-full border border-sea-500/25 bg-sea-500/10 text-sea-700 dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-200">
              <Star aria-hidden="true" className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-body-sm font-medium text-foreground">
                {review.rating.toFixed(1)} {ratingStars}
              </p>
              <p className="text-caption text-muted-foreground truncate">
                {review.business.name}
              </p>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-full border border-sea-500/25 bg-sea-500/10 text-sea-700 dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-200 text-caption font-medium">
              {review.customer.firstName[0]}{review.customer.lastName[0]}
            </span>
            <div className="min-w-0">
              <p className="text-body-sm font-medium text-foreground truncate">
                {review.customer.firstName} {review.customer.lastName}
              </p>
              <p className="text-caption text-muted-foreground truncate">
                {review.customer.user.email}
              </p>
            </div>
          </div>
          {review.comment && (
            <p className="mt-2 text-body-sm text-muted-foreground italic truncate">
              "{review.comment.slice(0, 120)}{review.comment.length > 120 ? "…" : ""}"
            </p>
          )}
        </div>

        <div className="mt-4">
          <label
            htmlFor="review-action-reason"
            className="text-caption font-medium text-foreground"
          >
            {meta.reasonLabel}{" "}
            <span
              className={cn(
                "font-normal",
                meta.reasonRequired
                  ? "text-red-700 dark:text-red-300"
                  : "text-muted-foreground dark:text-sky-400/65"
              )}
            >
              {meta.reasonRequired ? "(required)" : "(optional)"}
            </span>
          </label>
          <textarea
            id="review-action-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            rows={3}
            data-autofocus={meta.reasonRequired ? "" : undefined}
            aria-required={meta.reasonRequired}
            placeholder={meta.reasonPlaceholder}
            className="mt-1.5 w-full resize-none rounded-xl border border-border/70 bg-surface-raised/60 px-3 py-2.5 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/60 focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15"
          />
          <p className="mt-1 text-right font-mono text-[0.6rem] text-muted-foreground dark:text-sky-400/55">
            {reason.length}/500
          </p>
          {meta.reasonRequired && reason.trim().length === 0 && (
            <p className="mt-1 text-caption text-red-700 dark:text-red-300">
              A reason is required before this action can be confirmed.
            </p>
          )}
        </div>

        <div
          className={cn(
            "mt-4 flex items-start gap-2 rounded-xl border p-3",
            meta.noteTone
          )}
        >
          <NoteIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p className="text-caption text-muted-foreground dark:text-sky-300/70">
            {meta.note}
          </p>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            data-autofocus={meta.reasonRequired ? undefined : ""}
            onClick={onCancel}
            disabled={pending}
            className={buttonClass({
              variant: "outline",
              size: "default",
              className: "w-full sm:w-auto",
            })}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(reason.trim())}
            disabled={!canConfirm}
            className={buttonClass({
              variant: meta.destructive ? "ghost" : "gradient",
              size: "default",
              className: meta.destructive
                ? "w-full bg-amber-600 text-white hover:bg-amber-500 sm:w-auto"
                : "w-full sm:w-auto",
            })}
          >
            {pending ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <Icon aria-hidden="true" className="size-4" />
            )}
            {pending ? meta.pendingLabel : meta.confirmLabel}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}