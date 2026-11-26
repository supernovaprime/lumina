import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type AdminStatTone = "sea" | "sky" | "amber" | "red";

export function AdminStatCard({
  icon: Icon,
  trend,
  label,
  value,
  foot,
  tone = "sea",
}: {
  icon: LucideIcon;
  trend?: string;
  label: string;
  value: ReactNode;
  foot?: string;
  tone?: AdminStatTone;
}) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span
          className={cn(
            "stat-icon",
            tone === "sky" && "sky",
            tone === "amber" && "amber",
            tone === "red" && "red"
          )}
        >
          <Icon aria-hidden="true" />
        </span>
        {trend ? (
          <span
            className={cn(
              "trend",
              tone === "amber" && "amber",
              tone === "red" && "red"
            )}
          >
            {trend}
          </span>
        ) : null}
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {foot ? <div className="stat-foot">{foot}</div> : null}
    </article>
  );
}
