"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, Monitor, Save, Shield, Trash2 } from "lucide-react";
import { RoleBadge } from "@/components/Badges.jsx";
import { AlertBanner } from "@/components/UIStates.jsx";
import { formatDate, formatRelativeTime, getInitials } from "@/lib/format.js";

export default function AccountPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState(null);
  const [name, setName] = useState("");
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: "", text: "" });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState({ type: "", text: "" });

  const [sessionMsg, setSessionMsg] = useState({ type: "", text: "" });
  const [revoking, setRevoking] = useState(false);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    try {
      const [accRes, sessRes] = await Promise.all([
        fetch("/api/account", { cache: "no-store" }),
        fetch("/api/account/sessions", { cache: "no-store" }),
      ]);
      const accData = await accRes.json().catch(() => ({}));
      const sessData = await sessRes.json().catch(() => ({}));
      if (accRes.ok && accData.admin) {
        setAdmin(accData.admin);
        setName(accData.admin.name);
      }
      if (sessRes.ok) {
        setSessions(sessData.sessions || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAccount();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadAccount]);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg({ type: "", text: "" });
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setProfileMsg({ type: "error", text: data.error || "Unable to update profile." });
        return;
      }
      setAdmin(data.admin);
      setProfileMsg({ type: "success", text: "Display name updated." });
      router.refresh();
    } catch {
      setProfileMsg({ type: "error", text: "Network error." });
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPwMsg({ type: "", text: "" });
    if (newPassword !== confirmPassword) {
      setPwMsg({ type: "error", text: "New passwords do not match." });
      return;
    }

    setPwSaving(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPwMsg({ type: "error", text: data.error || "Unable to change password." });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwMsg({
        type: "success",
        text: `Password updated successfully.${
          data.revokedOtherSessions > 0
            ? ` Signed out ${data.revokedOtherSessions} other session(s).`
            : ""
        }`,
      });
      loadAccount();
    } catch {
      setPwMsg({ type: "error", text: "Network error." });
    } finally {
      setPwSaving(false);
    }
  }

  async function handleRevokeOthers() {
    setRevoking(true);
    setSessionMsg({ type: "", text: "" });
    try {
      const res = await fetch("/api/account/sessions?mode=others", { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSessionMsg({ type: "error", text: data.error || "Unable to revoke sessions." });
        return;
      }
      setSessionMsg({
        type: "success",
        text: `Signed out ${data.revoked || 0} other active session(s).`,
      });
      loadAccount();
    } finally {
      setRevoking(false);
    }
  }

  async function handleRevokeOne(sessionId) {
    setSessionMsg({ type: "", text: "" });
    const res = await fetch(`/api/account/sessions?id=${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      setSessionMsg({ type: "success", text: "Session revoked." });
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="space-y-5 max-w-3xl">
        <div className="gadaa-skeleton h-8 w-44 rounded" />
        <div className="gadaa-card p-6 space-y-4">
          <div className="gadaa-skeleton h-16 w-full rounded-xl" />
          <div className="gadaa-skeleton h-10 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  const hasPasswordProvider = admin?.authProviders?.includes("password");
  const otherSessionCount = sessions.filter((s) => !s.isCurrent).length;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-ink">
            My Account
          </h1>
          <p className="mt-1 text-[14px] text-ink-secondary">
            Manage your profile, password, and active login sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="gadaa-btn-secondary inline-flex items-center justify-center gap-2 px-4 py-2 text-[13px] font-medium text-[#DC2626]"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </div>

      {/* Profile Header + Display Name */}
      <section className="gadaa-card p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#12366B] text-[18px] font-bold text-white shrink-0">
            {getInitials(admin?.name)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-[18px] font-semibold text-ink">
                {admin?.name}
              </h2>
              <RoleBadge role={admin?.role} />
            </div>
            <p className="truncate text-[13px] text-ink-secondary">{admin?.email}</p>
          </div>
        </div>

        {profileMsg.text && (
          <AlertBanner variant={profileMsg.type}>{profileMsg.text}</AlertBanner>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-ink">
              Display name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="gadaa-input h-10 w-full px-3 text-[14px]"
            />
          </div>
          <p className="text-[12px] text-ink-muted">
            Administrators cannot change their own role.
          </p>
          <button
            type="submit"
            disabled={profileSaving}
            className="gadaa-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold"
          >
            {profileSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save display name
          </button>
        </form>
      </section>

      {/* Change Password */}
      <section className="gadaa-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-[#1769F5]" />
          <h2 className="text-[16px] font-semibold text-ink">
            {hasPasswordProvider ? "Change Password" : "Set a Password"}
          </h2>
        </div>

        {pwMsg.text && <AlertBanner variant={pwMsg.type}>{pwMsg.text}</AlertBanner>}

        <form onSubmit={handleChangePassword} className="space-y-4">
          {hasPasswordProvider && (
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-ink">
                Current password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="gadaa-input h-10 w-full px-3 text-[14px]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-ink">
                New password
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 10 chars, letters + numbers"
                className="gadaa-input h-10 w-full px-3 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-ink">
                Confirm new password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="gadaa-input h-10 w-full px-3 text-[14px]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={pwSaving}
            className="gadaa-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold"
          >
            {pwSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            Update password
          </button>
        </form>
      </section>

      {/* Active Sessions */}
      <section className="gadaa-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[16px] font-semibold text-ink">Active Sessions</h2>
            <p className="text-[12px] text-ink-secondary">
              {sessions.length} active session{sessions.length === 1 ? "" : "s"} on this account.
            </p>
          </div>
          {otherSessionCount > 0 && (
            <button
              type="button"
              disabled={revoking}
              onClick={handleRevokeOthers}
              className="gadaa-btn-secondary inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[12px] font-medium text-[#DC2626]"
            >
              Sign out other sessions
            </button>
          )}
        </div>

        {sessionMsg.text && (
          <AlertBanner variant={sessionMsg.type}>{sessionMsg.text}</AlertBanner>
        )}

        <ul className="divide-y divide-line">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-start justify-between gap-3 py-3.5">
              <div className="flex items-start gap-3 min-w-0">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-subtle text-ink-secondary">
                  <Monitor className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-[13px] font-medium text-ink">
                      {s.loginMethod === "google" ? "Google Sign-In" : "Email & Password"}
                    </span>
                    {s.isCurrent && (
                      <span className="rounded-full bg-[#16A34A]/12 px-2 py-0.5 text-[11px] font-medium text-[#15803D]">
                        Current session
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[12px] text-ink-secondary mt-0.5">
                    {s.userAgent}
                  </p>
                  <p className="text-[11px] text-ink-muted mt-0.5">
                    IP: {s.ipAddress} • Active {formatRelativeTime(s.lastActiveAt)} • Expires{" "}
                    {formatDate(s.expiresAt)}
                  </p>
                </div>
              </div>
              {!s.isCurrent && (
                <button
                  type="button"
                  onClick={() => handleRevokeOne(s.id)}
                  className="rounded-lg p-2 text-ink-muted hover:bg-[#DC2626]/10 hover:text-[#DC2626]"
                  title="Revoke session"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
