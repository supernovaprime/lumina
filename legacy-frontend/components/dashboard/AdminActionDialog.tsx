"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";

type AdminActionDialogProps = {
  title: string;
  description: string;
  confirmLabel?: string;
  requireReason?: boolean;
  destructive?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void> | void;
};

export function AdminActionDialog({
  title,
  description,
  confirmLabel = "Confirm",
  requireReason = false,
  destructive = false,
  onClose,
  onConfirm,
}: AdminActionDialogProps) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    if (requireReason && !reason.trim()) {
      toast.error("A reason is required.");
      return;
    }
    setBusy(true);
    try {
      await onConfirm(reason.trim());
      onClose();
    } catch {
      toast.error("That action could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cw-modal-backdrop" onClick={onClose} role="presentation">
      <section
        aria-labelledby="admin-action-title"
        aria-modal="true"
        className="cw-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <button aria-label="Close dialog" className="cw-modal-close" onClick={onClose} type="button">
          <X size={20} />
        </button>
        <h2 id="admin-action-title">{title}</h2>
        <p>{description}</p>
        {requireReason && (
          <label>
            Reason
            <textarea
              maxLength={500}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Explain why this change is needed..."
              value={reason}
            />
          </label>
        )}
        <div className="cw-modal-actions">
          <button className="cw-modal-cancel" onClick={onClose} type="button">
            Cancel
          </button>
          <button
            className={`cw-modal-confirm ${destructive ? "cw-modal-confirm-danger" : ""}`}
            disabled={busy}
            onClick={confirm}
            type="button"
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
