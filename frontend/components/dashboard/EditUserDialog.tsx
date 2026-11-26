"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  Loader2,
  Mail,
  ShieldCheck,
  Store,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { buttonClass } from "@/components/ui/button";
import { glassCardClass } from "@/components/ui/glass-card";
import type { UserRole } from "@/lib/api";
import { getUserName, type UserIdentity } from "@/components/dashboard/user-utils";
import { cn } from "@/lib/utils";

type EditUserDialogProps = {
  open: boolean;
  userId: string;
  user: {
    email: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    role: UserRole;
    isActive: boolean;
  } | null;
  loading: boolean;
  onClose: () => void;
  onSubmit: (id: string, data: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    role?: UserRole;
    isActive?: boolean;
  }) => void;
};

export function EditUserDialog({
  open,
  userId,
  user,
  loading,
  onClose,
  onSubmit,
}: EditUserDialogProps) {
  const reduceMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    role: "CUSTOMER" as UserRole,
    isActive: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open && user) {
      setFormData({
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone || "",
        role: user.role,
        isActive: user.isActive,
      });
      setErrors({});
    }
  }, [open, user]);

  useEffect(() => {
    if (!open) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (!submitting && !loading) onClose();
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) return;

      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex='-1'])"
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
  }, [open, submitting, loading, onClose]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = "First name is required";
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = "Last name is required";
    }

    if (formData.phone && !/^[\d\s+\-()]{10,}$/.test(formData.phone)) {
      newErrors.phone = "Enter a valid phone number";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!validateForm() || submitting) return;

    setSubmitting(true);
    onSubmit(userId, {
      firstName: formData.firstName.trim() || undefined,
      lastName: formData.lastName.trim() || undefined,
      phone: formData.phone.trim() || undefined,
      role: formData.role,
      isActive: formData.isActive,
    });
  };

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = event.target;
    const checked = type === "checkbox" ? (event.target as HTMLInputElement).checked : undefined;
    setFormData((prev) => ({ ...prev, [name]: checked ?? value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  if (!open) return null;

  const roleOptions: { value: UserRole; label: string; icon: typeof UserRound }[] = [
    { value: "CUSTOMER", label: "Customer", icon: UserRound },
    { value: "BUSINESS", label: "Business", icon: Store },
    { value: "ADMIN", label: "Admin", icon: ShieldCheck },
  ];

  return (
    <motion.div
      className="fixed inset-0 z-[80] grid place-items-center p-4"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduceMotion ? 0 : 0.18 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting && !loading) onClose();
      }}
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-user-dialog-title"
        className={cn(
          "relative w-full max-w-lg rounded-[1.5rem] overflow-hidden shadow-[0_40px_110px_-40px_rgba(0,0,0,0.65)]",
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
          disabled={submitting || loading}
          aria-label="Close edit user dialog"
          className="absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sea-500/60 disabled:opacity-50 dark:hover:bg-white/10 dark:hover:text-paper dark:focus-visible:ring-sea-300/60"
        >
          <X aria-hidden="true" className="size-4.5" />
        </button>

        {loading ? (
          <div className="flex min-h-[20rem] items-center justify-center">
            <Loader2 aria-hidden="true" className="size-8 animate-spin text-sea-600 dark:text-sea-300" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 sm:p-6">
            <div className="mb-6">
              <h2
                id="edit-user-dialog-title"
                className="font-display text-h3 font-semibold text-foreground"
              >
                Edit user
              </h2>
              <p className="mt-1.5 text-body-sm text-muted-foreground dark:text-sky-300/75">
                {user ? `Editing ${getUserName({ email: user.email, customer: { firstName: user.firstName, lastName: user.lastName }, business: null } as UserIdentity)}` : "Loading user details…"}
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="edit-firstName"
                    className="mb-1.5 block text-caption font-medium text-foreground"
                  >
                    First name
                  </label>
                  <input
                    id="edit-firstName"
                    name="firstName"
                    type="text"
                    value={formData.firstName}
                    onChange={handleChange}
                    autoComplete="given-name"
                    placeholder="John"
                    className={cn(
                      "h-10 w-full rounded-xl border bg-surface-raised/60 px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15",
                      errors.firstName && "border-red-500/50 focus:border-red-500/50"
                    )}
                    data-autofocus
                  />
                  {errors.firstName && (
                    <p className="mt-1.5 text-caption text-red-600 dark:text-red-400">
                      {errors.firstName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-lastName"
                    className="mb-1.5 block text-caption font-medium text-foreground"
                  >
                    Last name
                  </label>
                  <input
                    id="edit-lastName"
                    name="lastName"
                    type="text"
                    value={formData.lastName}
                    onChange={handleChange}
                    autoComplete="family-name"
                    placeholder="Doe"
                    className={cn(
                      "h-10 w-full rounded-xl border bg-surface-raised/60 px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15",
                      errors.lastName && "border-red-500/50 focus:border-red-500/50"
                    )}
                  />
                  {errors.lastName && (
                    <p className="mt-1.5 text-caption text-red-600 dark:text-red-400">
                      {errors.lastName}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-caption font-medium text-foreground">
                  Email (read-only)
                </label>
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground dark:text-sky-400/60"
                  />
                  <input
                    type="email"
                    value={user?.email || ""}
                    readOnly
                    className="h-10 w-full rounded-xl border bg-muted/50 pl-10 pr-3 text-body-sm text-muted-foreground outline-none dark:bg-white/[0.04] dark:border-white/10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-phone"
                  className="mb-1.5 block text-caption font-medium text-foreground"
                >
                  Phone number (optional)
                </label>
                <input
                  id="edit-phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  autoComplete="tel"
                  placeholder="+233 20 000 0000"
                  className={cn(
                    "h-10 w-full rounded-xl border bg-surface-raised/60 px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15",
                    errors.phone && "border-red-500/50 focus:border-red-500/50"
                  )}
                />
                {errors.phone && (
                  <p className="mt-1.5 text-caption text-red-600 dark:text-red-400">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="edit-role"
                  className="mb-1.5 block text-caption font-medium text-foreground"
                >
                  Role
                </label>
                <select
                  id="edit-role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="h-10 w-full appearance-none rounded-xl border bg-surface-raised/60 px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15"
                >
                  {roleOptions.map((role) => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="edit-isActive"
                  className="flex items-center gap-2 text-caption font-medium text-foreground"
                >
                  <input
                    id="edit-isActive"
                    name="isActive"
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={handleChange}
                    className="size-4 rounded border-border bg-surface-raised accent-sea-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sea-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised dark:border-white/20 dark:bg-white/10 dark:focus-visible:ring-sea-300/60 dark:focus-visible:ring-offset-sea-950"
                  />
                  Account active
                </label>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className={buttonClass({ variant: "outline", size: "default", className: "w-full sm:w-auto" })}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={buttonClass({ variant: "gradient", size: "default", className: "w-full sm:w-auto" })}
              >
                {submitting ? (
                  <>
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  "Save changes"
                )}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}