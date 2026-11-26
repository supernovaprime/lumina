"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Inbox,
  RefreshCw,
  XCircle,
} from "lucide-react";

import { AdminPageHeading } from "@/components/dashboard/AdminPageHeading";
import { buttonClass } from "@/components/ui/button";
import {
  ApiError,
  listAdminActivityLogs,
  type AdminActivityLog,
  type ApiListMeta,
} from "@/lib/api";
import { clearSession } from "@/lib/auth";
import { cn } from "@/lib/utils";

type LoadState = "loading" | "ready" | "error";

const emptyMeta: ApiListMeta = {
  page: 1,
  limit: 25,
  total: 0,
  totalPages: 0,
};

function formatActivityDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function ActivityLedgerManager() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);
  const [meta, setMeta] = useState<ApiListMeta>(emptyMeta);
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setState("loading");
    setError("");

    try {
      const result = await listAdminActivityLogs({ page, limit: 25 });
      setLogs(result.data);
      setMeta(result.meta);
      setState("ready");
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        clearSession();
        router.replace("/login");
        return;
      }

      setError(
        err instanceof ApiError ? err.message : "Unable to load activity logs.",
      );
      setState("error");
    }
  }, [page, router]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-3">
      <AdminPageHeading
        eyebrow="Insights"
        title="Activity ledger"
        description="Every dashboard action, success or failure, in one paginated ledger."
        actions={
          <button
            type="button"
            onClick={() => void load()}
            className={buttonClass({ variant: "gradientOutline", size: "sm" })}
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            Refresh
          </button>
        }
      />

      <section className="panel" aria-label="Full activity ledger">
        <div className="panel-head">
          <div>
            <h3>All activity</h3>
            <p>Showing 25 logs per page</p>
          </div>
          <span className="range">{meta.total} total</span>
        </div>

        <div className="ledger-list">
          {state === "loading" ? (
            <div className="ledger-state" role="status">
              <RefreshCw aria-hidden="true" className="size-5 animate-spin" />
              <p className="font-display text-body-sm font-semibold text-foreground">
                Loading activity ledger
              </p>
            </div>
          ) : state === "error" ? (
            <div className="ledger-state" role="alert">
              <XCircle aria-hidden="true" className="size-5 text-red-500" />
              <p className="font-display text-body-sm font-semibold text-foreground">
                Activity ledger unavailable
              </p>
              <p className="font-mono text-[0.58rem] uppercase tracking-[0.14em] text-muted-foreground">
                {error}
              </p>
              <button
                type="button"
                onClick={() => void load()}
                className={buttonClass({ variant: "gradientOutline", size: "sm" })}
              >
                Try again
              </button>
            </div>
          ) : logs.length === 0 ? (
            <div className="ledger-state" role="status">
              <Inbox aria-hidden="true" className="size-5" />
              <p className="font-display text-body-sm font-semibold text-foreground">
                No activity recorded yet
              </p>
              <p className="font-mono text-[0.58rem] uppercase tracking-[0.14em] text-muted-foreground">
                Dashboard actions will appear here
              </p>
            </div>
          ) : (
            <div className="space-y-2" role="log" aria-live="polite">
              {logs.map((entry) => {
                const failed = entry.status === "failed";
                const StatusIcon = failed ? XCircle : CheckCircle2;

                return (
                  <div
                    key={entry.id}
                    className={cn(
                      "activity-entry",
                      failed ? "activity-entry--failed" : "activity-entry--success",
                    )}
                  >
                    <StatusIcon aria-hidden="true" className="size-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-body-sm font-semibold text-foreground">
                        {entry.title}
                      </p>
                      <p className="mt-0.5 text-caption text-muted-foreground">
                        {entry.detail}
                      </p>
                      <p className="mt-1 font-mono text-[0.55rem] uppercase tracking-[0.12em] text-muted-foreground/80">
                        {entry.source} · {entry.actorId.slice(0, 8)}
                      </p>
                    </div>
                    <time
                      dateTime={entry.createdAt}
                      className="shrink-0 font-mono text-[0.55rem] uppercase tracking-[0.12em] text-muted-foreground"
                    >
                      {formatActivityDate(entry.createdAt)}
                    </time>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="ledger-pagination">
          <button
            type="button"
            disabled={page <= 1 || state === "loading"}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            className={buttonClass({ variant: "outline", size: "sm" })}
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
            Previous
          </button>
          <span className="font-mono text-caption uppercase tracking-[0.14em] text-muted-foreground">
            Page {meta.page || page} of {Math.max(1, meta.totalPages)}
          </span>
          <button
            type="button"
            disabled={meta.totalPages <= 1 || page >= meta.totalPages || state === "loading"}
            onClick={() => setPage((current) => current + 1)}
            className={buttonClass({ variant: "outline", size: "sm" })}
          >
            Next
            <ChevronRight aria-hidden="true" className="size-4" />
          </button>
        </div>
      </section>

      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-label text-muted">
        <span>
          Source: <code className="font-mono">GET /api/v1/admin/activity</code>
        </span>
      </p>
    </div>
  );
}
