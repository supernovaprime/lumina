"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  FileSpreadsheet,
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
  generateAdminReport,
  getAdminReportStatus,
  type AdminReportJob,
  type AdminReportQuery,
  type AdminReportType,
} from "@/lib/api";
import { clearSession } from "@/lib/auth";
import { cn } from "@/lib/utils";

type LoadState = "loading" | "ready" | "error";
type ReportStatus = "all" | "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

const PAGE_SIZE = 10;

const reportTypes: Array<{ value: AdminReportType; label: string; icon: typeof FileSpreadsheet }> = [
  { value: "bookings", label: "Bookings", icon: FileSpreadsheet },
  { value: "revenue", label: "Revenue", icon: FileSpreadsheet },
  { value: "businesses", label: "Businesses", icon: FileSpreadsheet },
  { value: "users", label: "Users", icon: FileSpreadsheet },
];

const statusFilters: Array<{ value: ReportStatus; label: string; icon: typeof Clock3 }> = [
  { value: "all", label: "All", icon: Clock3 },
  { value: "PENDING", label: "Pending", icon: Clock3 },
  { value: "PROCESSING", label: "Processing", icon: Loader2 },
  { value: "COMPLETED", label: "Completed", icon: CheckCircle2 },
  { value: "FAILED", label: "Failed", icon: XCircle },
];

const emptyMeta = { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 };

export function ReportsManager() {
  const router = useRouter();
  const requestRef = useRef(0);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [type, setType] = useState<AdminReportType>("bookings");
  const [businessId, setBusinessId] = useState("");
  const [statusFilter, setStatusFilter] = useState<ReportStatus>("all");
  const [page, setPage] = useState(1);
  const [jobs, setJobs] = useState<AdminReportJob[]>([]);
  const [meta, setMeta] = useState(emptyMeta);
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [pollingJobs, setPollingJobs] = useState<Set<string>>(new Set());
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const handleAuthFailure = useCallback(
    (err: unknown) => {
      if (!(err instanceof ApiError) || (err.status !== 401 && err.status !== 403)) {
        return false;
      }
      clearSession();
      toast.error(err.status === 401 ? "Session expired" : "Admin access required", {
        description: err.status === 401 ? "Please sign in again to manage reports." : "Your account no longer has admin access.",
      });
      router.replace("/login");
      return true;
    },
    [router]
  );

  const load = useCallback(async () => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;

    try {
      setState("loading");
      setError("");
      const result = await generateAdminReport({ from, to, type, businessId: businessId || undefined });
      if (requestRef.current !== requestId) return;

      const job = result.data;
      setJobs((prev) => [job, ...prev].slice(0, 50));
      setUpdatedAt(new Date());
      setState("ready");
      if (job.status !== "COMPLETED" && job.status !== "FAILED") {
        setPollingJobs((prev) => new Set(prev).add(job.jobId));
      }
    } catch (err) {
      if (requestRef.current !== requestId) return;
      if (handleAuthFailure(err)) return;
      setError(err instanceof ApiError ? err.message : "We couldn't generate the report.");
      setState("error");
    }
  }, [from, to, type, businessId, handleAuthFailure]);

  const handleGenerate = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!from || !to) {
      toast.error("Please select a date range.");
      return;
    }
    const fromDate = new Date(from);
    const toDate = new Date(to);
    const diffDays = Math.ceil((toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 90) {
      toast.error("Date range cannot exceed 90 days.");
      return;
    }
    setGenerating(true);
    await load();
    setGenerating(false);
  }, [from, to, load]);

  const checkStatus = useCallback(async (jobId: string) => {
    try {
      const result = await getAdminReportStatus(jobId);
      setJobs((prev) => prev.map((j) => (j.jobId === jobId ? result.data : j)));
      if (result.data.status === "COMPLETED" || result.data.status === "FAILED") {
        setPollingJobs((prev) => {
          const next = new Set(prev);
          next.delete(jobId);
          return next;
        });
      }
    } catch (err) {
      if (handleAuthFailure(err)) return;
      setPollingJobs((prev) => {
        const next = new Set(prev);
        next.delete(jobId);
        return next;
      });
    }
  }, [handleAuthFailure]);

  useEffect(() => {
    if (pollingJobs.size === 0) return;
    const interval = window.setInterval(() => {
      pollingJobs.forEach((jobId) => checkStatus(jobId));
    }, 3000);
    return () => window.clearInterval(interval);
  }, [pollingJobs, checkStatus]);

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const statusTone = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return "border-green-500/30 bg-green-500/10 text-green-800 dark:border-green-300/25 dark:bg-green-400/10 dark:text-green-100";
      case "FAILED":
        return "border-red-500/30 bg-red-500/10 text-red-800 dark:border-red-300/25 dark:bg-red-400/10 dark:text-red-100";
      case "PROCESSING":
        return "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:border-sky-300/25 dark:bg-sky-400/10 dark:text-sky-100";
      default:
        return "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:border-amber-300/25 dark:bg-amber-400/10 dark:text-amber-100";
    }
  };

  const completedCount = jobs.filter((job) => job.status === "COMPLETED").length;
  const activeCount = jobs.filter(
    (job) => job.status === "PENDING" || job.status === "PROCESSING"
  ).length;
  const failedCount = jobs.filter((job) => job.status === "FAILED").length;

  if (state === "loading" && jobs.length === 0) {
    return (
      <div className="space-y-3" role="status" aria-label="Loading reports">
        <section className={panelCardClass("p-6 sm:p-8")}>
          <div className="flex items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-sea-500/25 bg-sea-500/10 text-sea-700 dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-200">
              <Loader2 aria-hidden="true" className="size-5 animate-spin" />
            </span>
            <div>
              <p className="font-display text-title font-semibold text-foreground">Loading reports</p>
              <p className="mt-1 text-body-sm text-muted-foreground dark:text-sky-300/75">Fetching report history…</p>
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
        title="Report exports"
        description="Generate CSV snapshots of platform activity, track each job, and download finished exports."
        actions={
          <button
            type="button"
            onClick={() => void load()}
            disabled={state === "loading"}
            className="btn"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn("size-4", state === "loading" && "animate-spin")}
            />
            Refresh jobs
          </button>
        }
      />

      <section className="profile-card" aria-labelledby="reports-heading">
        <div className="hero-top" aria-hidden="true" />
        <div className="hero-content">
          <div className="portrait" aria-label="Reports">
            <FileSpreadsheet className="size-23" aria-hidden="true" />
          </div>
          <div className="identity">
            <div className="identity-kicker">
              <span className="role-pill">Insights</span>
              <span className="self-pill">CSV exports</span>
            </div>
            <h2 id="reports-heading" className="identity-name">
              Report exports
            </h2>
            <p
              className="contact"
              style={{ marginTop: "8px", fontSize: "12px", color: "var(--muted-foreground)" }}
            >
              Generate CSV snapshots of platform activity. Pick a date range,
              report type, and optional business scope. Download links expire
              after one hour.
            </p>
          </div>
                   
        </div>
        <dl className="meta-row">
          <div className="meta">
            <dt className="meta-label">Report types</dt>
            <dd className="meta-value">
              <FileSpreadsheet className="size-13" aria-hidden="true" />
              {reportTypes.length} available
            </dd>
          </div>
          <div className="meta">
            <dt className="meta-label">Scope</dt>
            <dd className="meta-value">
              <ShieldCheck className="size-13" aria-hidden="true" />
              {businessId ? "Single business" : "Whole platform"}
            </dd>
          </div>
          <div className="meta">
            <dt className="meta-label">Download links</dt>
            <dd className="meta-value">
              <Clock3 className="size-13" aria-hidden="true" />
              Expire after 1 hour
            </dd>
          </div>
          <div className="meta">
            <dt className="meta-label">Updated</dt>
            <dd className="meta-value">
              <RefreshCw className="size-13" aria-hidden="true" />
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
          <h3>Export queue</h3>
          <p>Generation health for the most recent jobs</p>
        </div>
        <span className="range">Last 50 jobs</span>
      </div>
      <section className="stats" aria-label="Report statistics">
        <AdminStatCard
          icon={FileSpreadsheet}
          label="Jobs"
          value={jobs.length}
          foot="Reports in the current window"
        />
        <AdminStatCard
          icon={CheckCircle2}
          label="Completed"
          value={completedCount}
          foot="Ready to download"
          tone="sky"
        />
        <AdminStatCard
          icon={Loader2}
          label="In progress"
          value={activeCount}
          foot="Pending or processing"
          tone="amber"
        />
        <AdminStatCard
          icon={XCircle}
          label="Failed"
          value={failedCount}
          foot="Need to be regenerated"
          tone="red"
        />
      </section>

      <div className="details-grid">
        <section className={panelCardClass("p-5 sm:p-6")}>
          <h2 className="font-display text-title font-semibold text-foreground">Generate report</h2>
          <p className="mt-1 text-caption text-muted-foreground dark:text-sky-300/70">Configure and create a new export job.</p>

          <form onSubmit={handleGenerate} className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="report-from" className="mb-1.5 block text-caption font-medium text-foreground">From date</label>
                <input id="report-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} required className="h-10 w-full rounded-xl border bg-surface-raised/60 px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15" />
              </div>
              <div>
                <label htmlFor="report-to" className="mb-1.5 block text-caption font-medium text-foreground">To date</label>
                <input id="report-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} required className="h-10 w-full rounded-xl border bg-surface-raised/60 px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15" />
              </div>
            </div>

            <div>
              <label htmlFor="report-type" className="mb-1.5 block text-caption font-medium text-foreground">Report type</label>
              <select id="report-type" value={type} onChange={(e) => setType(e.target.value as AdminReportType)} className="h-10 w-full appearance-none rounded-xl border bg-surface-raised/60 px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15">
                {reportTypes.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="report-business" className="mb-1.5 block text-caption font-medium text-foreground">Business (optional)</label>
              <input id="report-business" type="text" value={businessId} onChange={(e) => setBusinessId(e.target.value)} placeholder="Business ID to scope report" className="h-10 w-full rounded-xl border bg-surface-raised/60 px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15" />
            </div>

            <button type="submit" disabled={generating || !from || !to} className={buttonClass({ variant: "gradient", size: "default", className: "w-full sm:w-auto" })}>
              {generating ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <FileSpreadsheet aria-hidden="true" className="size-4" />}
              {generating ? "Generating…" : "Generate CSV"}
            </button>
          </form>

          {state === "error" && (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-200">
              <AlertTriangle aria-hidden="true" className="size-5 shrink-0" />
              <div className="min-w-0">
                <p className="font-medium">Failed to generate report</p>
                <p className="mt-0.5 text-caption text-red-700/80 dark:text-red-300/80">{error}</p>
              </div>
            </div>
          )}
        </section>

        <section className={panelCardClass("p-5 sm:p-6")}>
          <h2 className="font-display text-title font-semibold text-foreground">Recent jobs</h2>
          <p className="mt-1 text-caption text-muted-foreground dark:text-sky-300/70">Last 50 report generations.</p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              {statusFilters.map((filter) => (
                <button key={filter.value} type="button" onClick={() => setStatusFilter(filter.value)} aria-pressed={statusFilter === filter.value} className={cn("inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-caption font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sea-500/60 dark:focus-visible:ring-sea-300/60", statusFilter === filter.value ? "bg-sea-500/[0.15] text-sea-800 dark:bg-sea-400/[0.15] dark:text-sea-100" : "text-muted-foreground hover:bg-surface-raised hover:text-foreground dark:hover:bg-white/[0.06] dark:hover:text-paper")}>
                  <filter.icon aria-hidden="true" className="size-3.5" />
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse" role="grid" aria-label="Report jobs">
              <thead>
                <tr className="border-b border-border/60 dark:border-white/10">
                  <th className="text-left py-3 px-3 font-mono text-[0.62rem] font-medium uppercase tracking-[0.16em] text-muted-foreground/80 dark:text-sky-400/60">Type</th>
                  <th className="text-left py-3 px-3 font-mono text-[0.62rem] font-medium uppercase tracking-[0.16em] text-muted-foreground/80 dark:text-sky-400/60 hidden md:table-cell">Date range</th>
                  <th className="text-center py-3 px-3 font-mono text-[0.62rem] font-medium uppercase tracking-[0.16em] text-muted-foreground/80 dark:text-sky-400/60 hidden sm:table-cell">Status</th>
                  <th className="text-left py-3 px-3 font-mono text-[0.62rem] font-medium uppercase tracking-[0.16em] text-muted-foreground/80 dark:text-sky-400/60 hidden lg:table-cell">Business</th>
                  <th className="text-right py-3 px-3 font-mono text-[0.62rem] font-medium uppercase tracking-[0.16em] text-muted-foreground/80 dark:text-sky-400/60">Created</th>
                  <th className="text-right py-3 px-3 font-mono text-[0.62rem] font-medium uppercase tracking-[0.16em] text-muted-foreground/80 dark:text-sky-400/60">Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.length === 0 ? (
                  <tr><td colSpan={6} className="py-12 text-center text-muted-foreground dark:text-sky-400/60">No reports generated yet.</td></tr>
                ) : (
                  jobs
                    .filter((j) => statusFilter === "all" || j.status === statusFilter)
                    .map((job) => (
                      <tr key={job.jobId} className="border-b border-border/40 dark:border-white/5 last:border-0 transition-colors hover:bg-surface-raised/30 dark:hover:bg-white/[0.02]">
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-medium border-sea-500/30 bg-sea-500/10 text-sea-800 dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-100">
                            <FileSpreadsheet aria-hidden="true" className="size-3" />
                            {reportTypes.find((t) => t.value === job.type)?.label ?? job.type}
                          </span>
                        </td>
                        <td className="py-3 px-3 hidden md:table-cell">
                          <p className="text-caption font-mono text-muted-foreground">{job.type === "revenue" ? "Revenue" : "All"}</p>
                          <p className="text-caption text-muted-foreground/70 font-mono">{formatDate(job.from)} – {formatDate(job.to)}</p>
                        </td>
                        <td className="py-3 px-3 text-center hidden sm:table-cell">
                          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-medium", statusTone(job.status))}>
                            {job.status === "PROCESSING" && <Loader2 aria-hidden="true" className="size-3 animate-spin" />}
                            {job.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 hidden lg:table-cell text-caption text-muted-foreground font-mono">{job.businessId ? job.businessId.slice(0, 8) + "…" : "All"}</td>
                        <td className="py-3 px-3 text-right">
                          <p className="text-caption font-mono text-muted-foreground">{formatDate(job.createdAt)}</p>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {job.status === "COMPLETED" && job.downloadUrl && (
                              <a href={job.downloadUrl} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: "gradient", size: "icon", className: "text-white" })}><Download aria-hidden="true" className="size-4" /></a>
                            )}
                            {(job.status === "PENDING" || job.status === "PROCESSING") && (
                              <button type="button" onClick={() => checkStatus(job.jobId)} disabled={pollingJobs.has(job.jobId)} className={buttonClass({ variant: "ghost", size: "icon", className: "text-sky-600 hover:bg-sky-500/10 hover:text-sky-700 dark:text-sky-400 dark:hover:bg-sky-500/10 dark:hover:text-sky-300" })}><RefreshCw aria-hidden="true" className={cn("size-4", pollingJobs.has(job.jobId) && "animate-spin")} /></button>
                            )}
                            {job.status === "FAILED" && (
                              <button type="button" className={buttonClass({ variant: "ghost", size: "icon", className: "text-red-600 hover:bg-red-500/10 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-500/10 dark:hover:text-red-300" })} disabled><XCircle aria-hidden="true" className="size-4" /></button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}