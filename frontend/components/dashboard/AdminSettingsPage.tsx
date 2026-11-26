"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Camera,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Settings,
  Shield,
  Sun,
  User,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { buttonClass } from "@/components/ui/button";
import { panelCardClass } from "@/components/ui/glass-card";
import { AdminPageHeading } from "@/components/dashboard/AdminPageHeading";
import { AdminStatCard } from "@/components/dashboard/AdminStatCard";
import { AdminAvatar } from "@/components/dashboard/AdminAvatar";
import { LogoutConfirmDialog } from "@/components/dashboard/LogoutConfirmDialog";
import {
  ApiError,
  updateAdminProfile,
  uploadAdminAvatar,
  type AdminProfile,
} from "@/lib/api";
import {
  clearSession,
  getSession,
  updateSession,
  type AuthSession,
} from "@/lib/auth";
import { cn } from "@/lib/utils";

const ADMIN_PREFERENCES_KEY = "lumina.admin.preferences";
const ADMIN_PREFERENCES_EVENT = "lumina:admin-preferences-updated";
const SESSION_TIMEOUT_OPTIONS = [15, 30, 60] as const;

type ThemeChoice = "system" | "light" | "dark";
type SessionTimeout = (typeof SESSION_TIMEOUT_OPTIONS)[number];
type AdminPreferences = {
  sessionTimeout: SessionTimeout;
  emailNotifications: boolean;
};

const themeOptions: { value: ThemeChoice; label: string; icon: typeof Monitor }[] = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

export function AdminSettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<"profile" | "security" | "preferences">("profile");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [themeMounted, setThemeMounted] = useState(false);
  const [preferences, setPreferences] = useState<AdminPreferences>({
    sessionTimeout: 30,
    emailNotifications: true,
  });

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setThemeMounted(true);

    try {
      const stored = window.localStorage.getItem(ADMIN_PREFERENCES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<AdminPreferences>;
        const storedTimeout = parsed.sessionTimeout;
        setPreferences({
          sessionTimeout:
            storedTimeout === 15 || storedTimeout === 30 || storedTimeout === 60 ? storedTimeout : 30,
          emailNotifications:
            typeof parsed.emailNotifications === "boolean" ? parsed.emailNotifications : true,
        });
      }
    } catch {
      setPreferences({ sessionTimeout: 30, emailNotifications: true });
    }

    const current = getSession();
    if (!current) {
      router.replace("/login");
      return;
    }
    setSession(current);
    setFormData({
      name: current.user.name || "",
      email: current.user.email,
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
    setLoading(false);
  }, [router]);

  const handleInputChange = useCallback((name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }, [errors]);

  const handleAvatarUpload = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be less than 5MB.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "/api/backend"}/admin/profile/avatar`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getSession()?.accessToken}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new ApiError(error.message || "Upload failed", { status: response.status });
      }

      const result = await response.json();
      const newAvatarUrl = result.data?.avatarUrl;

      if (newAvatarUrl && session) {
        const updatedSession = {
          ...session,
          user: { ...session.user, avatarUrl: newAvatarUrl },
        };
        updateSession(updatedSession);
        setSession(updatedSession);
        toast.success("Avatar updated", { description: "Your profile picture has been changed." });
      }
      setPreviewUrl(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        toast.error("Session expired", { description: "Please sign in again." });
        router.replace("/login");
        return;
      }
      toast.error("Upload failed", { description: err instanceof ApiError ? err.message : "Please try again." });
    } finally {
      setUploading(false);
    }
  }, [router, session]);

  const handleAvatarPreview = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  }, []);

  const handleRemoveAvatar = useCallback(async () => {
    if (!session) return;
    setUploading(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "/api/backend"}/admin/profile/avatar`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${getSession()?.accessToken}`,
        },
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new ApiError(error.message || "Failed to remove avatar", { status: response.status });
      }

      const updatedSession = {
        ...session,
        user: { ...session.user, avatarUrl: undefined },
      };
      updateSession(updatedSession);
      setSession(updatedSession);
      toast.success("Avatar removed", { description: "Your profile picture has been reset to the generated avatar." });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        toast.error("Session expired", { description: "Please sign in again." });
        router.replace("/login");
        return;
      }
      toast.error("Failed to remove avatar", { description: err instanceof ApiError ? err.message : "Please try again." });
    } finally {
      setUploading(false);
    }
  }, [router, session]);

  const handleProfileSave = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setErrors((prev) => ({ ...prev, name: "Name is required" }));
      return;
    }

    setSaving(true);
    try {
      const result = await updateAdminProfile({ name: formData.name.trim() });
      const updatedSession = {
        ...session!,
        user: { ...session!.user, name: result.data.name },
      };
      updateSession(updatedSession);
      setSession(updatedSession);
      toast.success("Profile updated", { description: "Your name has been saved." });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        toast.error("Session expired", { description: "Please sign in again." });
        router.replace("/login");
        return;
      }
      toast.error("Failed to update profile", { description: err instanceof ApiError ? err.message : "Please try again." });
    } finally {
      setSaving(false);
    }
  }, [formData.name, router, session]);

  const handlePasswordChange = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!formData.currentPassword) newErrors.currentPassword = "Current password is required";
    if (!formData.newPassword) newErrors.newPassword = "New password is required";
    else if (formData.newPassword.length < 8) newErrors.newPassword = "Password must be at least 8 characters";
    if (formData.newPassword !== formData.confirmPassword) newErrors.confirmPassword = "Passwords do not match";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);
    try {
      await updateAdminProfile({
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });
      setFormData((prev) => ({ ...prev, currentPassword: "", newPassword: "", confirmPassword: "" }));
      toast.success("Password changed", { description: "Your password has been updated." });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        toast.error("Session expired", { description: "Please sign in again." });
        router.replace("/login");
        return;
      }
      if (err instanceof ApiError && err.status === 400) {
        setErrors({ currentPassword: "Current password is incorrect" });
        return;
      }
      toast.error("Failed to change password", { description: err instanceof ApiError ? err.message : "Please try again." });
    } finally {
      setSaving(false);
    }
  }, [formData.currentPassword, formData.newPassword, formData.confirmPassword, router]);

  const updatePreferences = useCallback((patch: Partial<AdminPreferences>, description: string) => {
    const next = { ...preferences, ...patch };
    setPreferences(next);
    window.localStorage.setItem(ADMIN_PREFERENCES_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(ADMIN_PREFERENCES_EVENT, { detail: next }));
    toast.success("Preference saved", { description });
  }, [preferences]);

  const handleThemeChange = useCallback((next: ThemeChoice) => {
    setTheme(next);
    toast.success("Theme updated", {
      description:
        next === "system"
          ? "Theme will follow your system preference."
          : `${next.charAt(0).toUpperCase()}${next.slice(1)} theme enabled.`,
    });
  }, [setTheme]);

  const handleSessionTimeoutChange = useCallback((event: React.ChangeEvent<HTMLSelectElement>) => {
    const next = Number(event.target.value) as SessionTimeout;
    if (!SESSION_TIMEOUT_OPTIONS.includes(next)) return;

    updatePreferences(
      { sessionTimeout: next },
      `You’ll be signed out after ${next} minutes of inactivity.`
    );
  }, [updatePreferences]);

  const handleEmailNotificationsToggle = useCallback(() => {
    const next = !preferences.emailNotifications;
    updatePreferences(
      { emailNotifications: next },
      next ? "Email notifications are on." : "Email notifications are off."
    );
  }, [preferences.emailNotifications, updatePreferences]);

  const handleSignOut = useCallback(() => {
    clearSession();
    setConfirmingSignOut(false);
    toast.success("Signed out", { description: "You have been securely signed out." });
    router.replace("/login");
  }, [router]);

  const requestSignOut = useCallback(() => {
    setConfirmingSignOut(true);
  }, []);

  const cancelSignOut = useCallback(() => {
    setConfirmingSignOut(false);
  }, []);

  const selectedTheme: ThemeChoice =
    themeMounted && (theme === "system" || theme === "light" || theme === "dark")
      ? theme
      : "system";

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Loader2 className="size-8 animate-spin text-sea-600" />
      </div>
    );
  }

  const avatarUrl = session?.user.avatarUrl ?? undefined;

  return (
    <div className="space-y-3">
      <AdminPageHeading
        eyebrow="Workspace"
        title="Admin settings"
        description="Manage your admin profile, security, and preferences. Each section saves independently."
        actions={
          <button type="button" onClick={requestSignOut} className="btn danger">
            <LogOut className="fa-logout size-4" aria-hidden="true" />
            Sign out
          </button>
        }
      />

      <section className="profile-card settings-profile-card" aria-labelledby="settings-heading">
        <div className="hero-content">
          <div className="settings-art" aria-hidden="true">
            <img src="/assets/Settings-pana.svg" alt="" width={112} height={112} />
          </div>
          <div className="identity">
            <div className="identity-kicker">
              <span className="role-pill">Account</span>
              <span className="self-pill">Settings</span>
            </div>
            <h2 id="settings-heading" className="identity-name">
              Account settings
            </h2>
            <p
              className="contact"
              style={{ marginTop: "8px", fontSize: "12px", color: "var(--muted-foreground)" }}
            >
              Manage your profile, security, and preferences. Changes are saved
              per-section.
            </p>
          </div>
        </div>
      </section>

      <div className="section-title">
        <div>
          <h3>Account snapshot</h3>
          <p>Your current console access at a glance</p>
        </div>
        <span className="range">This session</span>
      </div>
      <section className="stats" aria-label="Settings overview">
        <AdminStatCard
          icon={Shield}
          label="Role"
          value="Administrator"
          foot="Full platform access"
        />
        <AdminStatCard
          icon={CheckCircle2}
          label="Status"
          value="Active"
          foot="Account can sign in"
          tone="sky"
        />
        <AdminStatCard
          icon={Settings}
          label="Sections"
          value="3"
          foot="Profile, security, preferences"
        />
        <AdminStatCard
          icon={UserRound}
          label="Session"
          value="Live"
          foot="Signed in on this device"
          tone="amber"
        />
      </section>

      <div className="details-grid">
        <aside className="lg:sticky lg:top-24">
          <div className={panelCardClass("p-4")}>
            <AdminAvatar email={session?.user.email ?? ""} size="xl" className="mx-auto border-0 ring-0 shadow-none outline-none" />
            <div className="mt-4 text-center">
              <p className="font-medium text-foreground">{session?.user.name || "Administrator"}</p>
              <p className="mt-1 text-caption text-muted-foreground dark:text-sky-400/70">{session?.user.email}</p>
              <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-sea-500/30 bg-sea-500/10 px-2.5 py-1 text-[0.62rem] font-medium uppercase tracking-[0.1em] text-sea-700 dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-200">
                <Shield aria-hidden="true" className="size-3" />
                Admin
              </span>
            </div>
            <div className="mt-6 border-t border-border/60 pt-4 dark:border-white/10">
              <nav className="space-y-1" aria-label="Settings sections">
                {[
                  { id: "profile", label: "Profile", icon: User },
                  { id: "security", label: "Security", icon: Shield },
                  { id: "preferences", label: "Preferences", icon: UserRound },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id as typeof activeTab)}
                      className={cn(
                        "w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-body-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sea-500/60 dark:focus-visible:ring-sea-300/60",
                        isActive
                          ? "bg-sea-500/[0.12] text-sea-800 dark:bg-sea-400/10 dark:text-sea-100"
                          : "text-muted-foreground hover:bg-surface-raised/70 hover:text-foreground dark:hover:bg-white/[0.05] dark:hover:text-paper"
                      )}
                    >
                      <Icon aria-hidden="true" className="size-4" />
                      {tab.label}
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="mt-6 border-t border-border/60 pt-4 dark:border-white/10">
              <button
                type="button"
                onClick={requestSignOut}
                className={cn(
                  "w-full flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-body-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60",
                  "text-red-600 hover:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/10"
                )}
              >
                <LogOut aria-hidden="true" className="fa-logout size-4" />
                Sign out
              </button>
            </div>
          </div>
        </aside>

        <main className="min-w-0">
          {activeTab === "profile" && (
            <section className={panelCardClass("p-6 sm:p-8")}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-title font-semibold text-foreground">Profile</h2>
                  <p className="mt-1 text-caption text-muted-foreground dark:text-sky-300/70">Your public profile information.</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sea-500/25 bg-sea-500/10 px-2.5 py-1 font-mono text-[0.62rem] font-medium uppercase tracking-[0.1em] text-sea-700 dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-200">
                  <User aria-hidden="true" className="size-3" />
                  Public profile
                </span>
              </div>

              <div className="mt-6 space-y-6">
                <div className="flex flex-col items-center text-center">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Avatar preview" className="size-24 rounded-full object-cover ring-0 shadow-none outline-none" />
                  ) : (
                    <AdminAvatar
                      email={session?.user.email ?? ""}
                      size="xl"
                      className="border-0 ring-0 shadow-none outline-none"
                    />
                  )}
                  <p className="mt-3 text-body-sm font-medium text-foreground">{session?.user.name || "Administrator"}</p>
                  <p className="mt-1 text-caption text-muted-foreground dark:text-sky-400/60">
                    {avatarUrl ? "Custom avatar" : "Using generated avatar"}
                  </p>
                  {avatarUrl ? (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      disabled={uploading}
                      className={buttonClass({ variant: "ghost", size: "sm", className: "mt-3 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300" })}
                    >
                      Remove avatar
                    </button>
                  ) : null}
                </div>

                <div className="border-t border-border/60 pt-6 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <Camera aria-hidden="true" className="size-4 text-sea-600 dark:text-sea-300" />
                    <h3 className="text-body-sm font-medium text-foreground">Upload avatar</h3>
                  </div>
                  <p className="mt-1.5 text-caption text-muted-foreground dark:text-sky-300/70">JPG, PNG or WebP up to 5MB.</p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleAvatarPreview(file);
                        handleAvatarUpload(file);
                      }
                    }}
                    disabled={uploading}
                    className="sr-only"
                    id="avatar-upload"
                  />
                  <label
                    htmlFor="avatar-upload"
                    className={cn(
                      "mt-4 flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed bg-surface-raised/60 px-4 py-5 text-center text-body-sm font-medium transition-colors cursor-pointer",
                      uploading ? "opacity-50 cursor-not-allowed" : "border-sea-500/40 text-sea-700 hover:border-sea-500 hover:bg-sea-500/5 dark:text-sea-300 dark:hover:border-sea-400 dark:hover:bg-sea-400/5"
                    )}
                  >
                    {uploading ? (
                      <>
                        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                        Uploading…
                      </>
                    ) : (
                      <>
                        <Camera aria-hidden="true" className="size-4" />
                        Choose file
                      </>
                    )}
                    <span className="text-caption font-normal text-muted-foreground dark:text-sky-300/70">Drop a new picture here or browse</span>
                  </label>
                  {previewUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewUrl(null)}
                      className={buttonClass({ variant: "ghost", size: "sm", className: "mt-3 w-full text-muted-foreground dark:text-sky-300/75" })}
                    >
                      <X aria-hidden="true" className="size-3" />
                      Clear preview
                    </button>
                  )}
                </div>

                <div className="border-t border-border/60 pt-6 dark:border-white/10">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-body font-semibold text-foreground">Basic details</h3>
                      <p className="mt-1 text-caption text-muted-foreground dark:text-sky-300/70">Update how your account appears across Lumina.</p>
                    </div>
                  </div>
                  <form onSubmit={handleProfileSave} className="mt-5 space-y-5">
                    <div className="grid grid-cols-1 gap-5">
                      <div>
                        <label htmlFor="profile-name" className="mb-1.5 block text-caption font-medium text-foreground">Display name</label>
                        <div className="relative">
                          <User aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground dark:text-sky-400/60" />
                          <input
                            id="profile-name"
                            type="text"
                            value={formData.name}
                            onChange={(e) => handleInputChange("name", e.target.value)}
                            placeholder="Your name"
                            className={cn(
                              "h-11 w-full rounded-xl border bg-surface-raised/60 pl-10 pr-3 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15",
                              errors.name && "border-red-500/50 focus:border-red-500/50"
                            )}
                          />
                        </div>
                        {errors.name && <p className="mt-1.5 text-caption text-red-600 dark:text-red-400">{errors.name}</p>}
                      </div>
                      <div>
                        <label htmlFor="profile-email" className="mb-1.5 block text-caption font-medium text-foreground">Email address</label>
                        <div className="relative">
                          <Mail aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground dark:text-sky-400/60" />
                          <input
                            id="profile-email"
                            type="email"
                            value={formData.email}
                            disabled
                            className={cn(
                              "h-11 w-full rounded-xl border bg-surface-sunken/50 pl-10 pr-3 text-body-sm text-foreground outline-none dark:bg-white/[0.03]",
                              "cursor-not-allowed opacity-70"
                            )}
                          />
                        </div>
                        <p className="mt-1.5 text-caption text-muted-foreground dark:text-sky-400/60">Email cannot be changed from here.</p>
                      </div>
                    </div>

                    <div className="flex flex-col-reverse gap-3 border-t border-border/60 pt-4 dark:border-white/10 sm:flex-row sm:items-center sm:justify-end">
                      <span className="mr-auto text-caption text-muted-foreground dark:text-sky-300/70">Changes to your profile save per section.</span>
                      <button type="submit" disabled={saving} className={buttonClass({ variant: "gradient", size: "default", className: "w-full sm:w-auto" })}>
                        {saving ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <CheckCircle2 aria-hidden="true" className="size-4" />}
                        {saving ? "Saving…" : "Save changes"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </section>
          )}

          {activeTab === "security" && (
            <section className={panelCardClass("p-6 sm:p-8")}>
              <h2 className="font-display text-title font-semibold text-foreground">Security</h2>
              <p className="mt-1 text-caption text-muted-foreground dark:text-sky-300/70">Manage your password and account security.</p>

              <form onSubmit={handlePasswordChange} className="mt-6 space-y-4 max-w-md">
                <div>
                  <label htmlFor="current-password" className="mb-1.5 block text-caption font-medium text-foreground">Current password</label>
                  <div className="relative">
                    <Shield aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground dark:text-sky-400/60" />
                    <input
                      id="current-password"
                      type={showCurrentPassword ? "text" : "password"}
                      value={formData.currentPassword}
                      onChange={(e) => handleInputChange("currentPassword", e.target.value)}
                      autoComplete="current-password"
                      placeholder="Enter current password"
                      className={cn(
                        "h-10 w-full rounded-xl border bg-surface-raised/60 pl-10 pr-10 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15",
                        errors.currentPassword && "border-red-500/50 focus:border-red-500/50"
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword((p) => !p)}
                      aria-label={showCurrentPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground dark:text-sky-400/60 dark:hover:text-paper"
                    >
                      {showCurrentPassword ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
                    </button>
                  </div>
                  {errors.currentPassword && <p className="mt-1.5 text-caption text-red-600 dark:text-red-400">{errors.currentPassword}</p>}
                </div>

                <div>
                  <label htmlFor="new-password" className="mb-1.5 block text-caption font-medium text-foreground">New password</label>
                  <div className="relative">
                    <Shield aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground dark:text-sky-400/60" />
                    <input
                      id="new-password"
                      type={showNewPassword ? "text" : "password"}
                      value={formData.newPassword}
                      onChange={(e) => handleInputChange("newPassword", e.target.value)}
                      autoComplete="new-password"
                      placeholder="Min. 8 characters"
                      className={cn(
                        "h-10 w-full rounded-xl border bg-surface-raised/60 pl-10 pr-10 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15",
                        errors.newPassword && "border-red-500/50 focus:border-red-500/50"
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((p) => !p)}
                      aria-label={showNewPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground dark:text-sky-400/60 dark:hover:text-paper"
                    >
                      {showNewPassword ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
                    </button>
                  </div>
                  {errors.newPassword && <p className="mt-1.5 text-caption text-red-600 dark:text-red-400">{errors.newPassword}</p>}
                </div>

                <div>
                  <label htmlFor="confirm-password" className="mb-1.5 block text-caption font-medium text-foreground">Confirm new password</label>
                  <div className="relative">
                    <Shield aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground dark:text-sky-400/60" />
                    <input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      value={formData.confirmPassword}
                      onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                      autoComplete="new-password"
                      placeholder="Repeat new password"
                      className={cn(
                        "h-10 w-full rounded-xl border bg-surface-raised/60 pl-10 pr-10 text-body-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-paper dark:placeholder:text-sky-400/40 dark:focus:border-sea-300/45 dark:focus:ring-sea-300/15",
                        errors.confirmPassword && "border-red-500/50 focus:border-red-500/50"
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((p) => !p)}
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground dark:text-sky-400/60 dark:hover:text-paper"
                    >
                      {showConfirmPassword ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
                    </button>
                  </div>
                  {errors.confirmPassword && <p className="mt-1.5 text-caption text-red-600 dark:text-red-400">{errors.confirmPassword}</p>}
                </div>

                <p className="mt-2 text-caption text-muted-foreground dark:text-sky-400/60">Use a strong, unique password. Minimum 8 characters.</p>

                <button type="submit" disabled={saving} className={buttonClass({ variant: "gradient", size: "default", className: "w-full" })}>
                  {saving ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <CheckCircle2 aria-hidden="true" className="size-4" />}
                  {saving ? "Updating…" : "Change password"}
                </button>
              </form>
            </section>
          )}

          {activeTab === "preferences" && (
            <section className={panelCardClass("p-6 sm:p-8")}>
              <h2 className="font-display text-title font-semibold text-foreground">Preferences</h2>
              <p className="mt-1 text-caption text-muted-foreground dark:text-sky-300/70">Configure your admin console experience.</p>

              <div className="mt-6 space-y-6">
                <div className="border-t border-border/60 pt-6 first:border-t-0 first:pt-0">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-sea-500/25 bg-sea-500/10 text-sea-700 dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-200">
                        <UserRound aria-hidden="true" className="size-4" />
                      </span>
                      <div>
                        <h3 className="font-medium text-foreground">Theme</h3>
                        <p className="text-caption text-muted-foreground dark:text-sky-400/60">Choose your preferred color scheme.</p>
                      </div>
                    </div>
                    <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:justify-end" role="group" aria-label="Theme preference">
                      {themeOptions.map((option) => {
                        const Icon = option.icon;
                        const selected = selectedTheme === option.value;

                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => handleThemeChange(option.value)}
                            aria-pressed={selected}
                            className={buttonClass({
                              variant: selected ? "gradient" : "outline",
                              size: "sm",
                              className: "min-w-[5rem]",
                            })}
                          >
                            <Icon aria-hidden="true" className="size-4" />
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="border-t border-border/60 pt-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-sea-500/25 bg-sea-500/10 text-sea-700 dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-200">
                        <Shield aria-hidden="true" className="size-4" />
                      </span>
                      <div>
                        <h3 className="font-medium text-foreground">Session timeout</h3>
                        <p className="text-caption text-muted-foreground dark:text-sky-400/60">Automatically sign out after inactivity.</p>
                      </div>
                    </div>
                    <label className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
                      <span className="font-mono text-caption text-muted-foreground dark:text-sky-400/60">Inactivity limit</span>
                      <select
                        value={preferences.sessionTimeout}
                        onChange={handleSessionTimeoutChange}
                        className="h-11 w-full rounded-xl border border-border/70 bg-surface-raised px-3 text-sm text-foreground outline-none transition-colors focus:border-sea-500/60 focus:ring-2 focus:ring-sea-500/20 sm:w-40"
                      >
                        {SESSION_TIMEOUT_OPTIONS.map((minutes) => (
                          <option key={minutes} value={minutes}>{minutes} minutes</option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                <div className="border-t border-border/60 pt-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-sea-500/25 bg-sea-500/10 text-sea-700 dark:border-sea-300/25 dark:bg-sea-400/10 dark:text-sea-200">
                        <Mail aria-hidden="true" className="size-4" />
                      </span>
                      <div>
                        <h3 className="font-medium text-foreground">Email notifications</h3>
                        <p className="text-caption text-muted-foreground dark:text-sky-400/60">Receive email updates for important events.</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "font-mono text-caption uppercase tracking-wider",
                          preferences.emailNotifications
                            ? "text-sea-600 dark:text-sea-300"
                            : "text-muted-foreground dark:text-sky-400/60"
                        )}
                      >
                        {preferences.emailNotifications ? "On" : "Off"}
                      </span>
                      <button
                        type="button"
                        onClick={handleEmailNotificationsToggle}
                        className={cn(
                          "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border p-1 transition-all duration-200",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sea-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                          preferences.emailNotifications
                            ? "border-sea-400/60 bg-gradient-to-r from-sea-500 to-sky-400 shadow-[0_10px_28px_-12px_rgba(14,180,243,0.9)]"
                            : "border-border/70 bg-surface-sunken/70"
                        )}
                        role="switch"
                        aria-checked={preferences.emailNotifications}
                        aria-label="Email notifications"
                      >
                        <span
                          className={cn(
                            "grid size-6 place-items-center rounded-full shadow-sm transition-transform duration-200",
                            preferences.emailNotifications
                              ? "translate-x-6 bg-white text-sea-600"
                              : "translate-x-0 bg-surface-raised text-muted-foreground"
                          )}
                        >
                          {preferences.emailNotifications && <Check aria-hidden="true" className="size-3.5" />}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      <LogoutConfirmDialog
        open={confirmingSignOut}
        email={session?.user.email ?? ""}
        onCancel={cancelSignOut}
        onConfirm={handleSignOut}
      />
    </div>
  );
}