"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  StarHalf,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { AdminPageHeading } from "@/components/dashboard/AdminPageHeading";
import { AdminStatCard } from "@/components/dashboard/AdminStatCard";
import { AdminPagination } from "@/components/dashboard/AdminPagination";
import { ReviewActionDialog } from "@/components/dashboard/ReviewActionDialog";
import { buttonClass } from "@/components/ui/button";
import {
  ApiError,
  hideAdminReview,
  listAdminReviews,
  type AdminReviewListQuery,
  type AdminReviewSummary,
  type ApiListMeta,
  unhideAdminReview,
} from "@/lib/api";
import { clearSession } from "@/lib/auth";
import { cn } from "@/lib/utils";

type LoadState = "loading" | "ready" | "error";
type HiddenFilter = "all" | "visible" | "hidden";
type ActionType = "hide" | "unhide";
type ActionTarget = { review: AdminReviewSummary; action: ActionType };

const PAGE_SIZE = 10;

const hiddenFilters: Array<{
  value: HiddenFilter;
  label: string;
  icon: typeof Eye;
}> = [
  { value: "all", label: "All reviews", icon: Star },
  { value: "visible", label: "Visible", icon: Eye },
  { value: "hidden", label: "Hidden", icon: EyeOff },
];

const emptyMeta: ApiListMeta = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 0,
};

export function ReviewsManager() {
  const router = useRouter();
  const requestRef = useRef(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [hiddenFilter, setHiddenFilter] = useState<HiddenFilter>("all");
  const [minRating, setMinRating] = useState<number | "">("");
  const [maxRating, setMaxRating] = useState<number | "">("");
  const [page, setPage] = useState(1);
  const [reviews, setReviews] = useState<AdminReviewSummary[]>([]);
  const [meta, setMeta] = useState<ApiListMeta>(emptyMeta);
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [actionTarget, setActionTarget] = useState<ActionTarget | null>(null);
  const [actionPending, setActionPending] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 320);

    return () => window.clearTimeout(timer);
  }, [search]);

  const handleAuthFailure = useCallback(
    (err: unknown) => {
      if (
        !(err instanceof ApiError) ||
        (err.status !== 401 && err.status !== 403)
      ) {
        return false;
      }

      clearSession();
      toast.error(
        err.status === 401 ? "Session expired" : "Admin access required",
        {
          description:
            err.status === 401
              ? "Please sign in again to manage reviews."
              : "Your account no longer has admin access.",
        }
      );
      router.replace("/login");
      return true;
    },
    [router]
  );

  const load = useCallback(
    async (force = false) => {
      const requestId = requestRef.current + 1;
      requestRef.current = requestId;

      const query: AdminReviewListQuery = {
        q: debouncedSearch || undefined,
        isHidden:
          hiddenFilter === "all"
            ? undefined
            : hiddenFilter === "hidden",
        minRating: minRating !== "" ? minRating : undefined,
        maxRating: maxRating !== "" ? maxRating : undefined,
        page,
        limit: PAGE_SIZE,
      };

      try {
        const result = await listAdminReviews(query);
        if (requestRef.current !== requestId) return;

        const nextMeta = result.meta ?? emptyMeta;
        setReviews(result.data);
        setMeta(nextMeta);
        setUpdatedAt(new Date());
        setState("ready");
      } catch (err) {
        if (requestRef.current !== requestId) return;
        if (handleAuthFailure(err)) return;

        setError(
          err instanceof ApiError
            ? err.message
            : "We couldn't load the reviews."
        );
        setState("error");
      }
    },
    [debouncedSearch, handleAuthFailure, hiddenFilter, maxRating, minRating, page]
  );

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = useCallback(
    async (review: AdminReviewSummary, action: ActionType) => {
      setActionTarget({ review, action });
    },
    []
  );

  const handleActionConfirm = useCallback(
    async (reason: string) => {
      if (!actionTarget) return;
      const { review, action } = actionTarget;

      setActionPending(true);
      try {
        if (action === "hide") {
          await hideAdminReview(review.id, reason);
          toast.success("Review hidden", {
            description: "The review has been hidden and the business rating has been recomputed.",
          });
        } else {
          await unhideAdminReview(review.id);
          toast.success("Review restored", {
            description: "The review is now visible and the business rating has been recomputed.",
          });
        }
        setActionTarget(null);
        await load(true);
      } catch (err) {
        if (handleAuthFailure(err)) return;
        toast.error(
          action === "hide"
            ? "Couldn't hide review"
            : "Couldn't restore review",
        );
      } finally {
        setActionPending(false);
      }
    },
    [actionTarget, handleAuthFailure, load]
  );

  const handleActionCancel = useCallback(() => {
    setActionTarget(null);
  }, []);

  const ratingDisplay = useMemo(() => {
    return reviews.map((review) => ({
      ...review,
      ratingStars: "★".repeat(Math.floor(review.rating)) +
        (review.rating % 1 >= 0.5 ? "½" : "") +
        "☆".repeat(5 - Math.ceil(review.rating)),
    }));
  }, [reviews]);

  if (state === "loading" && reviews.length === 0) {
    return (
      <div className="space-y-3" role="status" aria-label="Loading reviews">
        <section className="profile-card">
          <div className="hero-top" aria-hidden="true"></div>
          <div className="hero-content">
            <div className="portrait" aria-label="Reviews">
              <Star className="size-23" aria-hidden="true" />
            </div>
            <div className="identity">
              <div className="identity-kicker">
                <span className="role-pill">Trust</span>
                <span className="status-pill">Active</span>
              </div>
              <h2 className="identity-name">Loading reviews</h2>
              <p className="contact" style={{ marginTop: "8px", fontSize: "12px", color: "var(--muted-foreground)" }}>
                Fetching moderation queue…
              </p>
            </div>
          </div>
        </section>
        <div className="stats">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="stat-card animate-pulse">
              <div className="h-4 w-3/4 rounded bg-muted/50 mx-auto" />
              <div className="mt-2 h-3 w-1/2 rounded bg-muted/50 mx-auto" />
              <div className="mt-2 h-3 w-1/3 rounded bg-muted/50 mx-auto" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <AdminPageHeading
        eyebrow="Trust & safety"
        title="Reviews moderation"
        description="Keep partner ratings honest and customer feedback civil. Hide reviews with a mandatory reason, restore when appropriate, and let rating recomputation run automatically."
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
            Refresh queue
          </button>
        }
      />

      <section className="profile-card" aria-labelledby="reviews-heading">
        <div className="hero-top" aria-hidden="true"></div>
        <div className="hero-content">
          <div className="portrait" aria-label="Reviews">
            <Star className="size-23" aria-hidden="true" />
          </div>
          <div className="identity">
            <div className="identity-kicker">
              <span className="role-pill">Trust</span>
              <span className="status-pill">Active</span>
            </div>
            <h2 id="reviews-heading" className="identity-name">Reviews moderation</h2>
            <p className="contact" style={{ marginTop: "8px", fontSize: "12px", color: "var(--muted-foreground)" }}>
              Keep partner ratings honest and customer feedback civil. Hide reviews with a mandatory reason, restore when appropriate. Rating recomputation runs automatically.
            </p>
          </div>
                   
        </div>
        <dl className="meta-row">
          <div className="meta">
            <dt className="meta-label">Scope</dt>
            <dd className="meta-value">
              <ShieldCheck className="size-13" aria-hidden="true" />
              {hiddenFilter === "all"
                ? "All reviews"
                : hiddenFilter === "hidden"
                  ? "Hidden only"
                  : "Visible only"}
            </dd>
          </div>
          <div className="meta">
            <dt className="meta-label">Rating window</dt>
            <dd className="meta-value">
              <Star className="size-13" aria-hidden="true" />
              {minRating || maxRating ? `${minRating || 1} – ${maxRating || 5}` : "Any rating"}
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
              <RefreshCw className="size-13" aria-hidden="true" />
              {updatedAt?.toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit",
              }) || "—"}
            </dd>
          </div>
        </dl>
      </section>

      <div className="section-title">
        <div>
          <h3>Moderation snapshot</h3>
          <p>Visibility and rating health for the reviews in view</p>
        </div>
        <span className="range">{meta.total} total reviews</span>
      </div>
      <section className="stats" aria-label="Review statistics">
        <AdminStatCard
          icon={Star}
          label="In queue"
          value={meta.total}
          foot="Reviews matching the filters"
        />
        <AdminStatCard
          icon={Eye}
          label="Visible"
          value={reviews.filter((review) => !review.isHidden).length}
          foot="Public reviews on this page"
          tone="sky"
        />
        <AdminStatCard
          icon={EyeOff}
          label="Hidden"
          value={reviews.filter((review) => review.isHidden).length}
          foot="Removed from public view"
          tone="amber"
        />
        <AdminStatCard
          icon={ShieldCheck}
          label="Average rating"
          value={
            reviews.length > 0
              ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
              : "—"
          }
          foot="Across the current page"
        />
      </section>

      {/* Filters */}
      <section className="panel" aria-label="Review filters">
        <div className="panel-head">
          <div>
            <h3>Filters</h3>
            <p>Search, visibility, and rating range</p>
          </div>
        </div>
        <div className="p-4 space-y-4" style={{ background: "var(--surface-raised)" }}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground dark:text-sky-400/60"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search business or customer…"
                  className="h-10 w-[220px] rounded-2xl border border-border bg-surface-raised pl-10 pr-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15"
                  aria-label="Search reviews"
                />
              </div>

              <div className="flex items-center gap-1.5">
                {hiddenFilters.map((filter) => (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => setHiddenFilter(filter.value)}
                    aria-pressed={hiddenFilter === filter.value}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-caption font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 dark:focus-visible:ring-sea-300/60",
                      hiddenFilter === filter.value
                        ? "bg-primary/15 text-primary dark:bg-sea-400/15 dark:text-sea-100"
                        : "text-muted-foreground hover:bg-surface-raised hover:text-foreground dark:hover:bg-white/[0.06] dark:hover:text-paper"
                    )}
                  >
                    <filter.icon aria-hidden="true" className="size-3.5" />
                    {filter.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-caption text-muted-foreground">Rating:</span>
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(e.target.value === "" ? "" : Number(e.target.value))}
                  className="h-10 rounded-2xl border border-border bg-surface-raised px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] focus:border-primary/60 focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15"
                  aria-label="Minimum rating"
                >
                  <option value="">Any</option>
                  <option value={1}>1+</option>
                  <option value={2}>2+</option>
                  <option value={3}>3+</option>
                  <option value={4}>4+</option>
                  <option value={5}>5</option>
                </select>
                <span className="text-muted-foreground">–</span>
                <select
                  value={maxRating}
                  onChange={(e) => setMaxRating(e.target.value === "" ? "" : Number(e.target.value))}
                  className="h-10 rounded-2xl border border-border bg-surface-raised px-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] focus:border-primary/60 focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15"
                  aria-label="Maximum rating"
                >
                  <option value="">Any</option>
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                  <option value={3}>3</option>
                  <option value={4}>4</option>
                  <option value={5}>5</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => load(true)}
                disabled={state === "loading"}
                className={buttonClass({ variant: "outline", size: "sm" })}
              >
                <RefreshCw aria-hidden="true" className="size-4" />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>

          {state === "error" && (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-destructive dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-200">
              <XCircle aria-hidden="true" className="size-5 shrink-0" />
              <div className="min-w-0">
                <p className="font-medium">Failed to load reviews</p>
                <p className="mt-0.5 text-caption text-destructive/80 dark:text-red-300/80">{error}</p>
              </div>
              <button
                type="button"
                onClick={() => load(true)}
                className="ml-auto shrink-0 rounded-lg border border-destructive/50 px-3 py-1.5 text-caption font-medium hover:bg-destructive/10"
              >
                Retry
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Reviews Table */}
      <section aria-label="Reviews" aria-busy={state === "loading"} className="panel">
        <div className="panel-head">
          <div className="flex items-center gap-2">
            <h3>Reviews</h3>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table" role="grid" aria-label="Reviews">
            <thead>
              <tr>
                <th>Review</th>
                <th className="hidden md:table-cell">Customer</th>
                <th className="hidden lg:table-cell">Business</th>
                <th className="text-center hidden sm:table-cell">Rating</th>
                <th>Status</th>
                <th className="text-right">Date</th>
                <th className="text-right" style={{ width: "120px" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reviews.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground dark:text-sky-400/60">
                    No reviews found matching your filters.
                  </td>
                </tr>
              ) : (
                reviews.map((review) => (
                  <tr
                    key={review.id}
                    className="transition-colors hover:bg-surface-raised/30 dark:hover:bg-white/[0.02]"
                  >
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/25 bg-primary/10 text-primary dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-200">
                          <Star aria-hidden="true" className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-body-sm text-foreground truncate">
                            {review.comment ? `"${review.comment.slice(0, 80)}${review.comment.length > 80 ? "…" : ""}"` : "<em>No comment</em>"}
                          </p>
                          {review.response && (
                            <p className="mt-0.5 text-caption text-primary dark:text-sea-300">
                              <MessageSquare aria-hidden="true" className="inline size-3" />
                              Business responded
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 hidden md:table-cell">
                      <div className="flex items-center gap-2">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full border border-primary/25 bg-primary/10 text-primary dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-200 text-caption font-medium">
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
                    </td>
                    <td className="py-3 px-3 hidden lg:table-cell">
                      <Link
                        href={`/admin/businesses/${review.bookingId}`}
                        className="text-body-sm font-medium text-primary hover:text-primary-hover hover:underline dark:text-sea-300 dark:hover:text-sea-200 truncate block"
                      >
                        {review.business.name}
                      </Link>
                    </td>
                    <td className="py-3 px-3 text-center hidden sm:table-cell">
                      <div className="flex items-center justify-center gap-1">
                        <span className="font-mono text-body-sm font-medium text-foreground">
                          {review.rating.toFixed(1)}
                        </span>
                        <span className="text-caption text-muted-foreground font-mono">
                          {"★".repeat(Math.floor(review.rating)) +
                            (review.rating % 1 >= 0.5 ? "½" : "") +
                            "☆".repeat(5 - Math.ceil(review.rating))}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-medium",
                          review.isHidden
                            ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:border-amber-300/25 dark:bg-amber-400/10 dark:text-amber-100"
                            : "border-green-500/30 bg-green-500/10 text-green-800 dark:border-green-300/25 dark:bg-green-400/10 dark:text-green-100"
                        )}
                      >
                        {review.isHidden ? (
                          <>
                            <EyeOff aria-hidden="true" className="size-3" />
                            Hidden
                          </>
                        ) : (
                          <>
                            <Eye aria-hidden="true" className="size-3" />
                            Visible
                          </>
                        )}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <p className="text-caption font-mono text-muted-foreground">
                        {new Date(review.createdAt).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                      <p className="text-caption text-muted-foreground/70 font-mono">
                        {new Date(review.createdAt).toLocaleTimeString(undefined, {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {!review.isHidden && (
                          <button
                            type="button"
                            onClick={() => handleAction(review, "hide")}
                            disabled={actionPending}
                            aria-label={`Hide review by ${review.customer.firstName}`}
                            className={buttonClass({
                              variant: "ghost",
                              size: "icon",
                              className: "text-amber-600 hover:bg-amber-500/10 hover:text-amber-700 dark:text-amber-400 dark:hover:bg-amber-500/10 dark:hover:text-amber-300",
                            })}
                          >
                            <EyeOff aria-hidden="true" className="size-4" />
                          </button>
                        )}
                        {review.isHidden && (
                          <button
                            type="button"
                            onClick={() => handleAction(review, "unhide")}
                            disabled={actionPending}
                            aria-label={`Restore review by ${review.customer.firstName}`}
                            className={buttonClass({
                              variant: "ghost",
                              size: "icon",
                              className: "text-green-600 hover:bg-green-500/10 hover:text-green-700 dark:text-green-400 dark:hover:bg-green-500/10 dark:hover:text-green-300",
                            })}
                          >
                            <Eye aria-hidden="true" className="size-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <AdminPagination
          page={meta.page}
          totalPages={meta.totalPages}
          total={meta.total}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </section>

      {/* Moderation Notes */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>Moderation notes</h3>
            <p>Guidelines for review moderation</p>
          </div>
        </div>
        <div className="p-4" style={{ background: "var(--surface-raised)" }}>
          <ul className="space-y-2 text-caption text-muted-foreground dark:text-sky-300/70">
            <li className="flex items-start gap-2">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-primary dark:text-sea-300" />
              Hiding a review requires a reason for the audit trail.
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-primary dark:text-sea-300" />
              Hidden reviews are excluded from the business's average rating.
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-primary dark:text-sea-300" />
              Restored reviews are immediately factored back into ratings.
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-primary dark:text-sea-300" />
              All actions are logged in the audit trail with the admin ID.
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-primary dark:text-sea-300" />
              Reviews are never deleted—only hidden from public view.
            </li>
          </ul>
        </div>
      </section>

      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-label text-muted-foreground dark:text-sky-400/60 mt-3">
        <span>Source: <code className="font-mono">GET /api/v1/admin/reviews</code></span>
        <span aria-hidden="true">·</span>
        <span>Search, filters, and pagination are server-backed</span>
      </p>

      <ReviewActionDialog
        open={!!actionTarget}
        action={actionTarget?.action ?? "hide"}
        review={actionTarget?.review ?? null}
        pending={actionPending}
        onCancel={handleActionCancel}
        onConfirm={handleActionConfirm}
      />
    </div>
  );
}