"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";

import {
  createAdminUser,
  updateAdminUser,
  type AdminUserDetail,
  type AdminUserSummary,
  type UserRole,
} from "@/lib/api";

type AdminUserFormDialogProps = {
  user?: AdminUserSummary | AdminUserDetail | null;
  onClose: () => void;
  onSaved: () => void;
};

const roles: UserRole[] = ["CUSTOMER", "BUSINESS", "ADMIN"];

export function AdminUserFormDialog({ user, onClose, onSaved }: AdminUserFormDialogProps) {
  const editing = Boolean(user);
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState(user?.customer?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.customer?.lastName ?? "");
  const [phone, setPhone] = useState(user?.customer?.phone ?? "");
  const [role, setRole] = useState<UserRole>(user?.role ?? "CUSTOMER");
  const [isActive, setIsActive] = useState(user?.isActive ?? true);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      if (editing && user) {
        await updateAdminUser(user.id, {
          firstName: firstName.trim() || undefined,
          lastName: lastName.trim() || undefined,
          phone: phone.trim() || undefined,
          role,
          isActive,
        });
        toast.success("User updated.");
      } else {
        await createAdminUser({
          email: email.trim(),
          password,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim() || undefined,
          role,
        });
        toast.success("User created.");
      }
      onSaved();
      onClose();
    } catch {
      toast.error(editing ? "Could not update this user." : "Could not create this user.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cw-modal-backdrop" onClick={onClose} role="presentation">
      <section
        aria-labelledby="admin-user-form-title"
        aria-modal="true"
        className="cw-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <button aria-label="Close dialog" className="cw-modal-close" onClick={onClose} type="button">
          <X size={20} />
        </button>
        <h2 id="admin-user-form-title">{editing ? "Edit user" : "Create user"}</h2>
        <p>{editing ? "Update account details and role." : "Add a new account to Lumina."}</p>

        <div className="cw-form-grid">
          <label className={editing ? "cw-form-full" : undefined}>
            Email
            <input
              disabled={editing}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              value={email}
            />
          </label>
          {!editing && (
            <label className="cw-form-full">
              Password
              <input
                autoComplete="new-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters with upper, lower and number"
                type="password"
                value={password}
              />
            </label>
          )}
          <label>
            First name
            <input onChange={(event) => setFirstName(event.target.value)} value={firstName} />
          </label>
          <label>
            Last name
            <input onChange={(event) => setLastName(event.target.value)} value={lastName} />
          </label>
          <label>
            Phone
            <input onChange={(event) => setPhone(event.target.value)} value={phone} />
          </label>
          <label>
            Role
            <select onChange={(event) => setRole(event.target.value as UserRole)} value={role}>
              {roles.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          {editing && (
            <label className="cw-form-full cw-form-check">
              <input
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                type="checkbox"
              />
              Account active
            </label>
          )}
        </div>

        <div className="cw-modal-actions">
          <button className="cw-modal-cancel" onClick={onClose} type="button">
            Cancel
          </button>
          <button className="cw-modal-confirm" disabled={busy} onClick={save} type="button">
            {busy ? "Saving…" : editing ? "Save changes" : "Create user"}
          </button>
        </div>
      </section>
    </div>
  );
}
