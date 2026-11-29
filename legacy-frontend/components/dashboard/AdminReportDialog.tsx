"use client";

import { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { toast } from "sonner";

import {
  generateAdminReport,
  getAdminReportStatus,
  type AdminReportJob,
  type AdminReportType,
} from "@/lib/api";

const reportTypes: AdminReportType[] = ["bookings", "revenue", "businesses", "users"];

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function AdminReportDialog({ onClose }: { onClose: () => void }) {
  const [from, setFrom] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 29);
    return isoDate(date);
  });
  const [to, setTo] = useState(() => isoDate(new Date()));
  const [type, setType] = useState<AdminReportType>("bookings");
  const [businessId, setBusinessId] = useState("");
  const [job, setJob] = useState<AdminReportJob | null>(null);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const poll = async (jobId: string) => {
    try {
      const status = await getAdminReportStatus(jobId);
      setJob(status.data);
      if (status.data.status === "COMPLETED") {
        toast.success("Report is ready to download.");
        return;
      }
      if (status.data.status === "FAILED") {
        toast.error(status.data.error || "Report generation failed.");
        return;
      }
      timer.current = window.setTimeout(() => poll(jobId), 2000);
    } catch {
      toast.error("Could not check the report status.");
    }
  };

  const generate = async () => {
    setBusy(true);
    try {
      const result = await generateAdminReport({
        from,
        to,
        type,
        businessId: businessId.trim() || undefined,
      });
      setJob(result.data);
      toast.success("Report generation started.");
      timer.current = window.setTimeout(() => poll(result.data.jobId), 1500);
    } catch {
      toast.error("Could not generate this report.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cw-modal-backdrop" onClick={onClose} role="presentation">
      <section
        aria-labelledby="admin-report-title"
        aria-modal="true"
        className="cw-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <button aria-label="Close dialog" className="cw-modal-close" onClick={onClose} type="button">
          <X size={20} />
        </button>
        <h2 id="admin-report-title">Generate report</h2>
        <p>Choose a date range and dataset. The maximum range is 90 days.</p>

        <div className="cw-form-grid">
          <label>
            From
            <input onChange={(event) => setFrom(event.target.value)} type="date" value={from} />
          </label>
          <label>
            To
            <input onChange={(event) => setTo(event.target.value)} type="date" value={to} />
          </label>
          <label>
            Dataset
            <select onChange={(event) => setType(event.target.value as AdminReportType)} value={type}>
              {reportTypes.map((item) => (
                <option key={item} value={item}>
                  {item.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label>
            Business ID (optional)
            <input
              onChange={(event) => setBusinessId(event.target.value)}
              placeholder="UUID"
              value={businessId}
            />
          </label>
        </div>

        {job && (
          <div className="cw-report-status">
            <span className={`cw-status cw-status-${job.status === "COMPLETED" ? "success" : job.status === "FAILED" ? "danger" : "pending"}`}>
              {job.status}
            </span>
            <span>{job.rowcount ?? 0} rows</span>
            {job.downloadUrl && (
              <a className="cw-view-all" href={job.downloadUrl} rel="noreferrer" target="_blank">
                <Download size={16} /> Download CSV
              </a>
            )}
          </div>
        )}

        <div className="cw-modal-actions">
          <button className="cw-modal-cancel" onClick={onClose} type="button">
            Close
          </button>
          <button className="cw-modal-confirm" disabled={busy} onClick={generate} type="button">
            {busy ? "Generating…" : "Generate"}
          </button>
        </div>
      </section>
    </div>
  );
}
