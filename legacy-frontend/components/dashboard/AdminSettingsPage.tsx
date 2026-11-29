"use client";

import { useEffect, useState } from "react";
import { Camera, Save, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";

import {
  deleteAdminAvatar,
  getAdminProfile,
  updateAdminProfile,
  uploadAdminAvatar,
} from "@/lib/api";
import { getSession, updateSession } from "@/lib/auth";

function displayName(email: string | undefined, fallback: string) {
  if (!email) return fallback;
  const local = email.split("@")[0] ?? fallback;
  return local
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function AdminSettingsPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    let active = true;
    const session = getSession();
    const fallbackName = session?.user?.name ?? displayName(session?.user?.email, "Admin");
    const fallbackEmail = session?.user?.email ?? "admin@lumina.com";
    const fallbackAvatar = session?.user?.avatarUrl ?? "/assets/admin-dashboard/admin-avatar.jpg";
    setName(fallbackName);
    setEmail(fallbackEmail);
    setAvatarUrl(fallbackAvatar);

    getAdminProfile()
      .then((profile) => {
        if (!active) return;
        const nextName = profile.data.name || fallbackName;
        const nextEmail = profile.data.email || fallbackEmail;
        setName(nextName);
        setEmail(nextEmail);
        setAvatarUrl(profile.data.avatarUrl || fallbackAvatar);
        if (session) {
          updateSession({
            ...session,
            user: { ...session.user, name: nextName, email: nextEmail, avatarUrl: profile.data.avatarUrl },
          });
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  const syncAvatar = (url: string | null) => {
    const session = getSession();
    if (!session) return;
    updateSession({
      ...session,
      user: { ...session.user, avatarUrl: url },
    });
  };

  const changeAvatar = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Avatar must be smaller than 2 MB.");
      return;
    }

    setUploadingAvatar(true);
    try {
      const avatar = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("read failed"));
        reader.readAsDataURL(file);
      });
      const result = await uploadAdminAvatar(avatar);
      const nextAvatar = result.data.avatarUrl ?? avatar;
      setAvatarUrl(nextAvatar);
      syncAvatar(nextAvatar);
      toast.success("Avatar updated.");
    } catch {
      toast.error("Could not update your avatar.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const removeAvatar = async () => {
    setUploadingAvatar(true);
    try {
      await deleteAdminAvatar();
      setAvatarUrl(null);
      syncAvatar(null);
      toast.success("Avatar removed.");
    } catch {
      toast.error("Could not remove your avatar.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const input = {
        name: name.trim() || undefined,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      };
      const profile = await updateAdminProfile(input);
      const nextName = profile.data.name ?? name;
      setName(nextName);
      setEmail(profile.data.email ?? email);
      if (profile.data.avatarUrl !== undefined) setAvatarUrl(profile.data.avatarUrl);
      const session = getSession();
      if (session) {
        updateSession({
          ...session,
          user: {
            ...session.user,
            name: nextName,
            email: profile.data.email ?? email,
            avatarUrl: profile.data.avatarUrl ?? avatarUrl,
          },
        });
      }
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Admin profile updated.");
    } catch {
      toast.error("Could not update your profile. Check your current password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <section className="cw-welcome cw-welcome-compact">
        <div>
          <div className="cw-eyebrow cw-eyebrow-dark">ACCOUNT</div>
          <h1>Settings</h1>
          <p>Manage your administrator profile and password.</p>
        </div>
      </section>

      <section className="cw-settings-grid">
        <article className="cw-panel cw-settings-profile">
          <div className="cw-settings-hero">
            <img alt="" src={avatarUrl || "/assets/admin-dashboard/admin-avatar.jpg"} />
            <div>
              <h2>{name || "Admin"}</h2>
              <p>{email}</p>
              <span className="cw-status cw-status-success">Administrator</span>
            </div>
          </div>
          <div className="cw-avatar-actions">
            <label className="cw-secondary-button">
              <Camera size={16} />
              <span>{uploadingAvatar ? "Uploading…" : "Change photo"}</span>
              <input
                accept="image/*"
                disabled={uploadingAvatar}
                onChange={(event) => {
                  void changeAvatar(event.target.files?.[0]);
                  event.target.value = "";
                }}
                type="file"
              />
            </label>
            {avatarUrl && avatarUrl !== "/assets/admin-dashboard/admin-avatar.jpg" && (
              <button
                className="cw-secondary-button cw-button-danger"
                disabled={uploadingAvatar}
                onClick={() => void removeAvatar()}
                type="button"
              >
                <Trash2 size={16} />
                <span>Remove</span>
              </button>
            )}
          </div>
          <div className="cw-settings-note">
            <ShieldCheck size={18} />
            <span>Admin sessions are protected and revoked when an account is disabled.</span>
          </div>
        </article>

        <article className="cw-panel cw-settings-form">
          <div className="cw-panel-heading">
            <h2>
              <UserRound size={20} /> Profile details
            </h2>
          </div>
          <label>
            Display name
            <input onChange={(event) => setName(event.target.value)} value={name} />
          </label>
          <label>
            Email
            <input disabled value={email} />
          </label>
          <div className="cw-form-divider" />
          <label>
            Current password
            <input
              autoComplete="current-password"
              onChange={(event) => setCurrentPassword(event.target.value)}
              placeholder="Required to change password"
              type="password"
              value={currentPassword}
            />
          </label>
          <label>
            New password
            <input
              autoComplete="new-password"
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Leave blank to keep current password"
              type="password"
              value={newPassword}
            />
          </label>
          <button className="cw-primary-button cw-save-button" disabled={saving} onClick={save} type="button">
            <Save size={18} />
            <span>{saving ? "Saving…" : "Save changes"}</span>
          </button>
        </article>
      </section>
    </>
  );
}
