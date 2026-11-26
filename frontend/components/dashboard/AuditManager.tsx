"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Calendar,
  ChevronRight,
  Clock3,
  Download,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { AdminPageHeading } from "@/components/dashboard/AdminPageHeading";
import { AdminStatCard } from "@/components/dashboard/AdminStatCard";
import { AdminPagination } from "@/components/dashboard/AdminPagination";
import { buttonClass } from "@/components/ui/button";
import { panelCardClass } from "@/components/ui/glass-card";
import {
  ApiError,
  listAdminAudit,
  type AdminAuditEntry,
  type AdminAuditQuery,
} from "@/lib/api";
import { clearSession } from "@/lib/auth";
import { cn } from "@/lib/utils";

type LoadState = "loading" | "ready" | "error";

const PAGE_SIZE = 20;

const emptyMeta = { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 };

export function AuditManager() {
  const router = useRouter();
  const requestRef = useRef(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [entity, setEntity] = useState("");
  const [action, setAction] = useState("");
  const [actorId, setActorId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [entries, setEntries] = useState<AdminAuditEntry[]>([]);
  const [meta, setMeta] = useState(emptyMeta);
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [search]);

  const handleAuthFailure = useCallback(
    (err: unknown) => {
      if (!(err instanceof ApiError) || (err.status !== 401 && err.status !== 403)) {
        return false;
      }
      clearSession();
      toast.error(err.status === 401 ? "Session expired" : "Admin access required", {
        description: err.status === 401 ? "Please sign in again to view audit trail." : "Your account no longer has admin access.",
      });
      router.replace("/login");
      return true;
    },
    [router]
  );

  const load = useCallback(async (force = false) => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;

    const query: AdminAuditQuery = {
      entity: entity || undefined,
      action: action || undefined,
      actorId: actorId || undefined,
      from: from || undefined,
      to: to || undefined,
      q: debouncedSearch || undefined,
      page,
      limit: PAGE_SIZE,
    };

    try {
      if (!force) setState("loading");
      setError("");
      const result = await listAdminAudit(query);
      if (requestRef.current !== requestId) return;

      const nextMeta = result.meta ?? emptyMeta;
      setEntries(result.data);
      setMeta(nextMeta);
      setUpdatedAt(new Date());
      setState("ready");
    } catch (err) {
      if (requestRef.current !== requestId) return;
      if (handleAuthFailure(err)) return;
      setError(err instanceof ApiError ? err.message : "We couldn't load the audit log.");
      setState("error");
    }
  }, [debouncedSearch, entity, action, actorId, from, to, page, handleAuthFailure]);

  useEffect(() => {
    load();
  }, [load]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const getActionTone = (action: string) => {
    if (action.includes("CREATE") || action.includes("APPROVE") || action.includes("ACTIVATE")) {
      return "border-green-500/30 bg-green-500/10 text-green-800 dark:border-green-300/25 dark:bg-green-400/10 dark:text-green-100";
    }
    if (action.includes("DELETE") || action.includes("DEACTIVATE") || action.includes("REJECT") || action.includes("HIDE") || action.includes("CANCEL")) {
      return "border-red-500/30 bg-red-500/10 text-red-800 dark:border-red-300/25 dark:bg-red-400/10 dark:text-red-100";
    }
    if (action.includes("UPDATE") || action.includes("UNHIDE") || action.includes("VERIFY")) {
      return "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:border-sky-300/25 dark:bg-sky-400/10 dark:text-sky-100";
    }
    return "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:border-amber-300/25 dark:bg-amber-400/10 dark:text-amber-100";
  };

  const getEntityIcon = (entityType: string) => {
    switch (entityType) {
      case "USER": return "👤";
      case "BUSINESS": return "🏢";
      case "BOOKING": return "📅";
      case "REVIEW": return "⭐";
      case "PAYMENT": return "💰";
      default: return "📋";
    }
  };

  const uniqueActors = new Set(entries.map((entry) => entry.actorId)).size;
  const uniqueEntities = new Set(entries.map((entry) => entry.entityType)).size;
  const uniqueActions = new Set(entries.map((entry) => entry.action)).size;

  if (state === "loading" && entries.length === 0) {
    return (
      <div className="space-y-3" role="status" aria-label="Loading audit trail">
        <section className={panelCardClass("p-6 sm:p-8")}>
          <div className="flex items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-sea-500/25 bg-sea-500/10 text-sea-700 dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-200">
              <Loader2 aria-hidden="true" className="size-5 animate-spin" />
            </span>
            <div>
              <p className="font-display text-title font-semibold text-foreground">Loading audit trail</p>
              <p className="mt-1 text-body-sm text-muted-foreground dark:text-sky-300/75">Fetching admin action log…</p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <AdminPageHeading
        eyebrow="Insights"
        title="Audit trail"
        description="A read-only ledger of administrator actions across users, businesses, bookings, reviews, and payments. Every entry is immutable and timestamped."
        actions={
          <button
            type="button"
            onClick={() => load(true)}
            disabled={state === "loading"}
            className="btn"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn("size-4", state === "loading" && "animate-spin")}
            />
            Refresh log
          </button>
        }
      />

      <section className="profile-card" aria-labelledby="audit-heading">
        <div className="hero-top" aria-hidden="true" />
        <div className="hero-content">
          <div className="portrait" aria-label="Audit trail">
            <FileText className="size-23" aria-hidden="true" />
          </div>
          <div className="identity">
            <div className="identity-kicker">
              <span className="role-pill">Insights</span>
              <span className="self-pill">Read-only ledger</span>
            </div>
            <h2 id="audit-heading" className="identity-name">
              Audit trail
            </h2>
            <p
              className="contact"
              style={{ marginTop: "8px", fontSize: "12px", color: "var(--muted-foreground)" }}
            >
              A read-only ledger of administrator actions across users,
              businesses, bookings, reviews, and payments. All entries are
              immutable and timestamped.
            </p>
          </div>
                   
        </div>
        <dl className="meta-row">
          <div className="meta">
            <dt className="meta-label">Entity scope</dt>
            <dd className="meta-value">
              <ShieldCheck className="size-13" aria-hidden="true" />
              {entity || "All entities"}
            </dd>
          </div>
          <div className="meta">
            <dt className="meta-label">Window</dt>
            <dd className="meta-value">
              <Calendar className="size-13" aria-hidden="true" />
              {from || to ? `${from || "Start"} → ${to || "Today"}` : "All time"}
            </dd>
          </div>
          <div className="meta">
            <dt className="meta-label">Page</dt>
            <dd className="meta-value">
              <ChevronRight className="size-13" aria-hidden="true" />
              {meta.page} of {Math.max(meta.totalPages, 1)}
            </dd>
          </div>
          <div className="meta">
            <dt className="meta-label">Updated</dt>
            <dd className="meta-value">
              <Clock3 className="size-13" aria-hidden="true" />
              {updatedAt
                ? updatedAt.toLocaleTimeString("en-GB", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "—"}
            </dd>
          </div>
        </dl>
      </section>

      <div className="section-title">
        <div>
          <h3>Ledger snapshot</h3>
          <p>Activity recorded across the current page</p>
        </div>
        <span className="range">Newest first</span>
      </div>
      <section className="stats" aria-label="Audit statistics">
        <AdminStatCard
          icon={FileText}
          label="Entries"
          value={meta.total}
          foot="Actions in the filtered log"
        />
        <AdminStatCard
          icon={ShieldCheck}
          label="Actors"
          value={uniqueActors}
          foot="Distinct administrators on this page"
          tone="sky"
        />
        <AdminStatCard
          icon={Calendar}
          label="Entities"
          value={uniqueEntities}
          foot="Entity types touched here"
        />
        <AdminStatCard
          icon={Eye}
          label="Actions"
          value={uniqueActions}
          foot="Distinct actions recorded here"
          tone="amber"
        />
      </section>

      <div className="details-grid">
        <section className={panelCardClass("p-5 sm:p-6")}>
          <h2 className="font-display text-title font-semibold text-foreground">Filters</h2>
          <p className="mt-1 text-caption text-muted-foreground dark:text-sky-300/70">Narrow the audit log by any combination.</p>

          <form onSubmit={(e) => { e.preventDefault(); load(true); }} className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="audit-search" className="mb-1.5 block text-caption font-medium text-foreground">Search</label>
                <div className="relative">
                  <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground dark:text-sky-400/60" />
                  <input id="audit-search" type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search metadata, IDs…" className="h-10 w-full rounded-xl border bg-surface-raised/60 pl-10 pr-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15" />
                </div>
              </div>
              <div>
                <label htmlFor="audit-entity" className="mb-1.5 block text-caption font-medium text-foreground">Entity type</label>
                <select id="audit-entity" value={entity} onChange={(e) => setEntity(e.target.value)} className="h-10 w-full appearance-none rounded-xl border bg-surface-raised/60 px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15">
                  <option value="">All entities</option>
                  <option value="USER">User</option>
                  <option value="BUSINESS">Business</option>
                  <option value="BOOKING">Booking</option>
                  <option value="REVIEW">Review</option>
                  <option value="PAYMENT">Payment</option>
                </select>
              </div>
              <div>
                <label htmlFor="audit-action" className="mb-1.5 block text-caption font-medium text-foreground">Action</label>
                <input id="audit-action" type="text" value={action} onChange={(e) => setAction(e.target.value)} placeholder="e.g. USER_DEACTIVATED" className="h-10 w-full rounded-xl border bg-surface-raised/60 px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15" />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="audit-actor" className="mb-1.5 block text-caption font-medium text-foreground">Actor ID</label>
                <input id="audit-actor" type="text" value={actorId} onChange={(e) => setActorId(e.target.value)} placeholder="Admin user ID" className="h-10 w-full rounded-xl border bg-surface-raised/60 px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15" />
              </div>
              <div>
                <label htmlFor="audit-from" className="mb-1.5 block text-caption font-medium text-foreground">From date</label>
                <input id="audit-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10 w-full rounded-xl border bg-surface-raised/60 px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15" />
              </div>
              <div>
                <label htmlFor="audit-to" className="mb-1.5 block text-caption font-medium text-foreground">To date</label>
                <input id="audit-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10 w-full rounded-xl border bg-surface-raised/60 px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15" />
              </div>
              <div className="flex items-end">
                <button type="submit" className={buttonClass({ variant: "outline", size: "default", className: "w-full" })}><RefreshCw aria-hidden="true" className="size-4" /> Apply</button>
              </div>
            </div>
          </form>

          {state === "error" && (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-200">
              <AlertTriangle aria-hidden="true" className="size-5 shrink-0" />
              <div className="min-w-0">
                <p className="font-medium">Failed to load audit log</p>
                <p className="mt-0.5 text-caption text-red-700/80 dark:text-red-300/80">{error}</p>
              </div>
              <button type="button" onClick={() => load(true)} className="ml-auto shrink-0 rounded-lg border border-red-500/50 px-3 py-1.5 text-caption font-medium hover:bg-red-500/10">Retry</button>
            </div>
          )}
        </section>

        <section className={panelCardClass("p-5 sm:p-6")}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-title font-semibold text-foreground">Audit entries</h2>
              <p className="mt-1 text-caption text-muted-foreground dark:text-sky-300/70">Newest first. Click a row to expand metadata.</p>
            </div>
            <button type="button" onClick={() => load(true)} disabled={state === "loading"} className={buttonClass({ variant: "ghost", size: "sm" })}><RefreshCw aria-hidden="true" className={cn("size-4", state === "loading" && "animate-spin")} /><span className="hidden sm:inline ml-1">Refresh</span></button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse" role="grid" aria-label="Audit trail">
              <thead>
                <tr className="border-b border-border/60 dark:border-white/10">
                  <th className="text-left py-3 px-3 font-mono text-[0.62rem] font-medium uppercase tracking-[0.16em] text-muted-foreground/80 dark:text-sky-400/60 w-10"></th>
                  <th className="text-left py-3 px-3 font-mono text-[0.62rem] font-medium uppercase tracking-[0.16em] text-muted-foreground/80 dark:text-sky-400/60">Action</th>
                  <th className="text-left py-3 px-3 font-mono text-[0.62rem] font-medium uppercase tracking-[0.16em] text-muted-foreground/80 dark:text-sky-400/60 hidden md:table-cell">Entity</th>
                  <th className="text-left py-3 px-3 font-mono text-[0.62rem] font-medium uppercase tracking-[0.16em] text-muted-foreground/80 dark:text-sky-400/60 hidden lg:table-cell">Actor</th>
                  <th className="text-right py-3 px-3 font-mono text-[0.62rem] font-medium uppercase tracking-[0.16em] text-muted-foreground/80 dark:text-sky-400/60">Time</th>
                </tr>
              </thead>
              <tbody>
                {entries.length === 0 ? (
                  <tr><td colSpan={5} className="py-12 text-center text-muted-foreground dark:text-sky-400/60">No audit entries found.</td></tr>
                ) : (
                  entries.map((entry) => (
                    <tr key={entry.id} className="border-b border-border/40 dark:border-white/5 last:border-0 transition-colors hover:bg-surface-raised/30 dark:hover:bg-white/[0.02] cursor-pointer" onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}>
                      <td className="py-3 px-3 text-center">
                        <span aria-label={entry.entityType} className="text-xl">{getEntityIcon(entry.entityType)}</span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-medium font-mono", getActionTone(entry.action))}>
                            {entry.action}
                          </span>
                          {expandedId === entry.id && <ChevronRight className="size-4 text-muted-foreground" />}
                        </div>
                      </td>
                      <td className="py-3 px-3 hidden md:table-cell">
                        <div className="flex items-center gap-2">
                          <span className="grid size-7 shrink-0 place-items-center rounded-full border border-sea-500/25 bg-sea-500/10 text-sea-700 dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-200 text-caption font-mono">
                            {entry.entityId.slice(0, 6)}
                          </span>
                          <span className="text-body-sm font-medium text-foreground font-mono">{entry.entityType}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 hidden lg:table-cell text-caption text-muted-foreground font-mono">{entry.actorId.slice(0, 8)}…</td>
                      <td className="py-3 px-3 text-right">
                        <p className="text-caption font-mono text-muted-foreground">{formatDate(entry.createdAt)}</p>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {expandedId && entries.find((e) => e.id === expandedId) && (
            <div className="mt-4 animate-slide-down rounded-xl border border-sea-500/25 bg-sea-500/5 p-4 dark:border-sea-400/20 dark:bg-sea-400/5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-body font-semibold text-foreground">Metadata</h3>
                <button type="button" onClick={() => setExpandedId(null)} className={buttonClass({ variant: "ghost", size: "icon" })}><X aria-hidden="true" className="size-4" /></button>
              </div>
              <pre className="mt-3 overflow-x-auto rounded-lg bg-surface-sunken/50 p-3 font-mono text-[0.65rem] text-foreground dark:bg-white/[0.03]">
                {JSON.stringify(entries.find((e) => e.id === expandedId)?.metadata, null, 2)}
              </pre>
            </div>
          )}

          <AdminPagination page={meta.page} totalPages={meta.totalPages} total={meta.total} pageSize={PAGE_SIZE} onPageChange={setPage} />
        </section>
      </div>
    </div>
  );
}