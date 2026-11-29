"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";

import { createAdminActivityLog } from "@/lib/api";

export function AdminActivityDialog({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [status, setStatus] = useState<"success" | "failed">("success");
  const [source, setSource] = useState("dashboard");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await createAdminActivityLog({
        title: title.trim(),
        detail: detail.trim(),
        status,
        source: source.trim() || "dashboard",
      });
      toast.success("Activity logged.");
      onClose();
    } catch {
      toast.error("Could not log this activity.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cw-modal-backdrop" onClick={onClose} role="presentation">
      <section
        aria-labelledby="admin-activity-title"
        aria-modal="true"
        className="cw-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <button aria-label="Close dialog" className="cw-modal-close" onClick={onClose} type="button">
          <X size={20} />
        </button>
        <h2 id="admin-activity-title">Log activity</h2>
        <p>Add a manual entry to the admin activity ledger.</p>

        <div className="cw-form-grid">
          <label className="cw-form-full">
            Title
            <input maxLength={160} onChange={(event) => setTitle(event.target.value)} value={title} />
          </label>
          <label className="cw-form-full">
            Detail
            <textarea
              maxLength={500}
              onChange={(event) => setDetail(event.target.value)}
              value={detail}
            />
          </label>
          <label>
            Status
            <select onChange={(event) => setStatus(event.target.value as "success" | "failed")} value={status}>
              <option value="success">Success</option>
              <option value="failed">Failed</option>
            </select>
          </label>
          <label>
            Source
            <input onChange={(event) => setSource(event.target.value)} value={source} />
          </label>
        </div>

        <div className="cw-modal-actions">
          <button className="cw-modal-cancel" onClick={onClose} type="button">
            Cancel
          </button>
          <button className="cw-modal-confirm" disabled={busy} onClick={save} type="button">
            {busy ? "Saving…" : "Log activity"}
          </button>
        </div>
      </section>
    </div>
  );
}
