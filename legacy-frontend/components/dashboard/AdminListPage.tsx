"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import { toast } from "sonner";

import {
  deleteReview,
  hideAdminReview,
  listAdminActivityLogs,
  listAdminAudit,
  listAdminBookings,
  listAdminBusinesses,
  listAdminReportJobs,
  listAdminReviews,
  listAdminUsers,
  unhideAdminReview,
  type ApiListMeta,
} from "@/lib/api";
import { AdminActionDialog } from "@/components/dashboard/AdminActionDialog";
import { AdminActivityDialog } from "@/components/dashboard/AdminActivityDialog";
import { AdminReportDialog } from "@/components/dashboard/AdminReportDialog";
import { AdminUserFormDialog } from "@/components/dashboard/AdminUserFormDialog";

export type AdminListKind =
  | "users"
  | "businesses"
  | "bookings"
  | "reviews"
  | "reports"
  | "activity"
  | "audit";

type RowAction = {
  label: string;
  tone?: "danger" | "primary";
  run: (reason: string) => Promise<void> | void;
};

type Row = {
  id: string;
  primary: string;
  secondary: string;
  meta: string;
  status?: string;
  href?: string;
  image?: string;
  actions?: RowAction[];
};

type ActionDialogState = {
  title: string;
  description: string;
  confirmLabel?: string;
  requireReason?: boolean;
  destructive?: boolean;
  onConfirm: (reason: string) => Promise<void> | void;
};

const headings: Record<AdminListKind, { title: string; description: string; eyebrow: string }> = {
  users: {
    eyebrow: "PEOPLE",
    title: "Users",
    description: "Manage customers, partners and administrator accounts.",
  },
  businesses: {
    eyebrow: "PARTNERS",
    title: "Businesses",
    description: "Verify car wash partners and keep their listings accurate.",
  },
  bookings: {
    eyebrow: "OPERATIONS",
    title: "Bookings",
    description: "Review every booking across the Lumina platform.",
  },
  reviews: {
    eyebrow: "MODERATION",
    title: "Reviews",
    description: "Keep feedback useful, fair and safe for customers.",
  },
  reports: {
    eyebrow: "INSIGHTS",
    title: "Reports",
    description: "Track generated exports and their current status.",
  },
  activity: {
    eyebrow: "OVERSIGHT",
    title: "Activity",
    description: "A live ledger of administrator actions.",
  },
  audit: {
    eyebrow: "SECURITY",
    title: "Audit trail",
    description: "Inspect the immutable record of platform changes.",
  },
};

const businessImages = [
  "/assets/admin-dashboard/wash-glossworks.jpg",
  "/assets/admin-dashboard/wash-urban-shine.jpg",
  "/assets/admin-dashboard/wash-detail-lab.jpg",
];

function asText(value: unknown, fallback = "—") {
  if (value === null || value === undefined || value === "") return fallback;
  return String(value);
}

function statusTone(status: string | undefined) {
  const value = (status ?? "").toUpperCase();
  if (["APPROVED", "ACTIVE", "COMPLETED", "VISIBLE", "SUCCESS"].includes(value)) return "success";
  if (["PENDING", "PROCESSING", "IN_PROGRESS", "CONFIRMED"].includes(value)) return "pending";
  if (["REJECTED", "INACTIVE", "FAILED", "HIDDEN", "CANCELLED", "REFUNDED"].includes(value)) return "danger";
  return "neutral";
}

export function AdminListPage({ kind }: { kind: AdminListKind }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [meta, setMeta] = useState<ApiListMeta | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [actionDialog, setActionDialog] = useState<ActionDialogState | null>(null);
  const [userDialog, setUserDialog] = useState(false);
  const [reportDialog, setReportDialog] = useState(false);
  const [activityDialog, setActivityDialog] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);

    const load = async () => {
      switch (kind) {
        case "users": {
          const result = await listAdminUsers({ q: query || undefined, page, limit: 12 });
          return {
            meta: result.meta,
            rows: result.data.map<Row>((user) => ({
              id: user.id,
              primary:
                user.customer?.firstName || user.business?.name || user.email,
              secondary: user.email,
              meta: `${user.role} · Joined ${asText(user.createdAt).slice(0, 10)}`,
              status: user.isActive ? "ACTIVE" : "INACTIVE",
              href: `/admin/users/${user.id}`,
            })),
          };
        }
        case "businesses": {
          const result = await listAdminBusinesses({ q: query || undefined, page, limit: 12 });
          return {
            meta: result.meta,
            rows: result.data.map<Row>((business, index) => ({
              id: business.id,
              primary: business.name,
              secondary: `${business.city || business.address} · ${business._count?.services ?? 0} services`,
              meta: `${Number(business.rating || 0).toFixed(1)}★ · ${business.reviewCount ?? 0} reviews`,
              status: business.verificationStatus,
              href: `/admin/businesses/${business.id}`,
              image: businessImages[index % businessImages.length],
            })),
          };
        }
        case "bookings": {
          const result = await listAdminBookings({ page, limit: 12 });
          return {
            meta: result.meta,
            rows: result.data.map<Row>((booking) => ({
              id: booking.id,
              primary: booking.service?.name ?? "Booking",
              secondary: `${booking.customer?.firstName ?? ""} ${booking.customer?.lastName ?? ""} · ${booking.business?.name ?? ""}`,
              meta: `${asText(booking.date).slice(0, 10)} · ${asText(booking.timeSlot)}`,
              status: booking.status,
              href: `/admin/bookings/${booking.id}`,
            })),
          };
        }
        case "reviews": {
          const result = await listAdminReviews({ q: query || undefined, page, limit: 12 });
          return {
            meta: result.meta,
            rows: result.data.map<Row>((review) => ({
              id: review.id,
              primary: review.business?.name ?? "Business",
              secondary: `${review.customer?.firstName ?? ""} ${review.customer?.lastName ?? ""}`,
              meta: `${review.rating}★ · ${asText(review.comment).slice(0, 48)}`,
              status: review.isHidden ? "HIDDEN" : "VISIBLE",
              actions: [
                review.isHidden
                  ? { label: "Unhide", tone: "primary" as const, run: () => reviewAction(review.id, "unhide") }
                  : { label: "Hide", tone: "danger" as const, run: () => reviewAction(review.id, "hide") },
                { label: "Delete", tone: "danger" as const, run: () => reviewAction(review.id, "delete") },
              ],
            })),
          };
        }
        case "reports": {
          const result = await listAdminReportJobs({ page, limit: 12 });
          return {
            meta: result.meta,
            rows: result.data.map<Row>((job) => ({
              id: job.jobId,
              primary: asText(job.type, "Report").replaceAll("_", " "),
              secondary: job.jobId,
              meta: `${asText(job.createdAt, "Unknown date").slice(0, 10)} · ${job.rowcount ?? 0} rows`,
              status: job.status,
            })),
          };
        }
        case "activity": {
          const result = await listAdminActivityLogs({ page, limit: 12 });
          return {
            meta: result.meta,
            rows: result.data.map<Row>((entry) => ({
              id: entry.id,
              primary: entry.title,
              secondary: entry.detail,
              meta: `${entry.source} · ${asText(entry.createdAt).slice(0, 16).replace("T", " ")}`,
              status: entry.status,
            })),
          };
        }
        case "audit": {
          const result = await listAdminAudit({ q: query || undefined, page, limit: 12 });
          return {
            meta: result.meta,
            rows: result.data.map<Row>((entry) => ({
              id: entry.id,
              primary: entry.action.replaceAll("_", " "),
              secondary: `${entry.entityType} · ${entry.entityId.slice(0, 8)}`,
              meta: asText(entry.createdAt).slice(0, 16).replace("T", " "),
            })),
          };
        }
      }
    };

    load()
      .then((result) => {
        if (!active) return;
        setRows(result.rows);
        setMeta(result.meta);
      })
      .catch(() => {
        if (active) {
          setFailed(true);
          setRows([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [kind, page, query, refreshKey]);

  const refresh = () => setRefreshKey((current) => current + 1);

  const reviewAction = (id: string, action: "hide" | "unhide" | "delete") => {
    if (action === "unhide") {
      setActionDialog({
        title: "Unhide review",
        description: "This review will become visible to customers again.",
        confirmLabel: "Unhide review",
        onConfirm: async () => {
          await unhideAdminReview(id);
          toast.success("Review is visible again.");
          refresh();
        },
      });
      return;
    }
    if (action === "delete") {
      setActionDialog({
        title: "Delete review",
        description: "This permanently removes the review and cannot be undone.",
        confirmLabel: "Delete review",
        destructive: true,
        onConfirm: async () => {
          await deleteReview(id);
          toast.success("Review deleted.");
          refresh();
        },
      });
      return;
    }
    setActionDialog({
      title: "Hide review",
      description: "Hidden reviews are excluded from the business rating.",
      confirmLabel: "Hide review",
      requireReason: true,
      destructive: true,
      onConfirm: async (reason) => {
        await hideAdminReview(id, reason);
        toast.success("Review hidden.");
        refresh();
      },
    });
  };

  const heading = headings[kind];
  const canGoBack = page > 1;
  const canGoForward = Boolean(meta && page < meta.totalPages);
  const searchable = useMemo(
    () => ["users", "businesses", "reviews", "audit"].includes(kind),
    [kind],
  );

  return (
    <>
      <section className="cw-welcome cw-welcome-compact">
        <div>
          <div className="cw-eyebrow cw-eyebrow-dark">{heading.eyebrow}</div>
          <h1>{heading.title}</h1>
          <p>{heading.description}</p>
        </div>
        {kind === "users" && (
          <button className="cw-primary-button" onClick={() => setUserDialog(true)} type="button">
            <Plus size={18} />
            <span>New user</span>
          </button>
        )}
        {kind === "reports" && (
          <button className="cw-primary-button" onClick={() => setReportDialog(true)} type="button">
            <Plus size={18} />
            <span>Generate report</span>
          </button>
        )}
        {kind === "activity" && (
          <button className="cw-primary-button" onClick={() => setActivityDialog(true)} type="button">
            <Plus size={18} />
            <span>Log activity</span>
          </button>
        )}
      </section>

      <section className="cw-panel cw-list-panel">
        <div className="cw-panel-heading">
          <h2>
            <Search size={20} /> {heading.title} directory
          </h2>
          {searchable && (
            <label className="cw-table-search">
              <Search size={16} />
              <input
                aria-label={`Search ${heading.title.toLowerCase()}`}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Search..."
                value={query}
              />
            </label>
          )}
        </div>

        {loading ? (
          <p className="cw-empty-inline">Loading records…</p>
        ) : failed ? (
          <p className="cw-empty-inline">This section could not be loaded right now.</p>
        ) : rows.length === 0 ? (
          <p className="cw-empty-inline">No records found.</p>
        ) : (
          <div className="cw-row-list">
            {rows.map((row) => {
              const content = (
                <>
                  {row.image && <img alt="" className="cw-row-image" src={row.image} />}
                  <span className="cw-row-main">
                    <strong>{row.primary}</strong>
                    <small>{row.secondary}</small>
                  </span>
                  <span className="cw-row-meta">{row.meta}</span>
                  {row.status && (
                    <span className={`cw-status cw-status-${statusTone(row.status)}`}>
                      {row.status.replaceAll("_", " ")}
                    </span>
                  )}
                  {row.actions && row.actions.length > 0 && (
                    <span className="cw-row-actions">
                      {row.actions.map((action) => (
                        <button
                          className={`cw-row-action ${action.tone === "danger" ? "cw-row-action-danger" : ""}`}
                          key={action.label}
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            void action.run("");
                          }}
                          type="button"
                        >
                          {action.label}
                        </button>
                      ))}
                    </span>
                  )}
                  <span className="cw-round-arrow">
                    <ArrowRight size={17} />
                  </span>
                </>
              );

              return row.href ? (
                <Link className="cw-row" href={row.href} key={row.id}>
                  {content}
                </Link>
              ) : (
                <button
                  className="cw-row"
                  key={row.id}
                  onClick={() => toast.info(`${row.primary} selected`)}
                  type="button"
                >
                  {content}
                </button>
              );
            })}
          </div>
        )}

        <div className="cw-pagination">
          <button
            disabled={!canGoBack}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            type="button"
          >
            <ChevronLeft size={16} /> Previous
          </button>
          <span>
            Page {meta?.page ?? page} of {meta?.totalPages ?? 1}
          </span>
          <button
            disabled={!canGoForward}
            onClick={() => setPage((current) => current + 1)}
            type="button"
          >
            Next <ChevronRight size={16} />
          </button>
        </div>
      </section>

      {actionDialog && (
        <AdminActionDialog
          confirmLabel={actionDialog.confirmLabel}
          destructive={actionDialog.destructive}
          description={actionDialog.description}
          onClose={() => setActionDialog(null)}
          onConfirm={actionDialog.onConfirm}
          requireReason={actionDialog.requireReason}
          title={actionDialog.title}
        />
      )}
      {userDialog && (
        <AdminUserFormDialog onClose={() => setUserDialog(false)} onSaved={refresh} />
      )}
      {reportDialog && <AdminReportDialog onClose={() => setReportDialog(false)} />}
      {activityDialog && (
        <AdminActivityDialog onClose={() => setActivityDialog(false)} />
      )}
    </>
  );
}
