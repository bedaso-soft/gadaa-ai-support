"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, ShieldCheck, X } from "lucide-react";
import { AdminStatusBadge, RoleBadge } from "./Badges.jsx";
import { AlertBanner, TableSkeleton } from "./UIStates.jsx";
import { formatDate, getInitials } from "@/lib/format.js";

const ROLE_CARDS = [
  {
    role: "owner",
    title: "Owner",
    desc: "Full access: dashboard, leads, conversations, system status, settings, inviting admins, changing roles, and deactivating accounts.",
  },
  {
    role: "admin",
    title: "Admin",
    desc: "View dashboard, manage leads, inspect conversations, view system status, and view settings.",
  },
  {
    role: "support",
    title: "Support Staff",
    desc: "View leads, inspect conversations, and update lead statuses. No settings or administrator management.",
  },
];

export default function AdminsClient({ currentAdminId }) {
  const [admins, setAdmins] = useState([]);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "", inviteUrl: null });

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({ name: "", email: "", role: "support" });
  const [inviting, setInviting] = useState(false);

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admins", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to load administrators.");
        return;
      }
      setAdmins(data.admins || []);
      setEmailConfigured(Boolean(data.emailConfigured));
    } catch {
      setError("Network error while loading administrators.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAdmins();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadAdmins]);

  async function handleInvite(e) {
    e.preventDefault();
    setInviting(true);
    setError("");
    setFeedback({ type: "", text: "", inviteUrl: null });

    try {
      const res = await fetch("/api/admins/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inviteForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to invite administrator.");
        return;
      }
      setFeedback({
        type: data.emailSent ? "success" : "warning",
        text: data.message,
        inviteUrl: data.inviteUrl || null,
      });
      setInviteForm({ name: "", email: "", role: "support" });
      setInviteOpen(false);
      loadAdmins();
    } catch {
      setError("Network error while sending invitation.");
    } finally {
      setInviting(false);
    }
  }

  async function handleUpdateAdmin(id, payload) {
    setError("");
    setFeedback({ type: "", text: "", inviteUrl: null });
    try {
      const res = await fetch(`/api/admins/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to update administrator.");
        return;
      }
      setFeedback({ type: "success", text: "Administrator updated.", inviteUrl: null });
      loadAdmins();
    } catch {
      setError("Network error while updating administrator.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-ink">
            Admin Management
          </h1>
          <p className="mt-1 text-[14px] text-ink-secondary">
            Invite authorized administrators, manage roles, and deactivate accounts. No public registration is allowed.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          className="gadaa-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-semibold"
        >
          <Plus className="h-4 w-4" />
          Invite Administrator
        </button>
      </div>

      {!emailConfigured && (
        <AlertBanner variant="info">
          Email delivery is not configured on this server (<code>RESEND_API_KEY</code> /{" "}
          <code>EMAIL_FROM</code>). Creating an invitation generates a one-time setup link you can share securely.
        </AlertBanner>
      )}

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {feedback.text && (
        <AlertBanner variant={feedback.type || "info"}>
          <div className="space-y-2">
            <p>{feedback.text}</p>
            {feedback.inviteUrl && (
              <div className="rounded-lg border border-line bg-card p-2.5 font-mono text-[12px] text-ink break-all">
                {feedback.inviteUrl}
              </div>
            )}
          </div>
        </AlertBanner>
      )}

      {/* Role Reference */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {ROLE_CARDS.map((card) => (
          <div key={card.role} className="gadaa-card p-4 space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#1769F5]" />
              <RoleBadge role={card.role} />
            </div>
            <p className="text-[12.5px] text-ink-secondary leading-relaxed">{card.desc}</p>
          </div>
        ))}
      </div>

      {/* Admins table */}
      <div className="gadaa-card overflow-hidden">
        {loading ? (
          <TableSkeleton rows={3} cols={5} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-line bg-subtle/60 text-[12px] font-medium text-ink-secondary">
                <tr>
                  <th className="px-5 py-3">Administrator</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 hidden md:table-cell">Last login</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {admins.map((item) => {
                  const isSelf = item.id === currentAdminId;
                  const isOwner = item.role === "owner";
                  return (
                    <tr key={item.id} className="hover:bg-subtle/35">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#12366B] text-[11px] font-semibold text-white">
                            {getInitials(item.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-ink">
                              {item.name} {isSelf && <span className="text-ink-muted font-normal">(You)</span>}
                            </div>
                            <div className="truncate text-[12px] text-ink-secondary">
                              {item.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {isOwner || isSelf ? (
                          <RoleBadge role={item.role} />
                        ) : (
                          <select
                            value={item.role}
                            onChange={(e) =>
                              handleUpdateAdmin(item.id, { role: e.target.value })
                            }
                            className="gadaa-input h-8 px-2.5 text-[12px]"
                          >
                            <option value="admin">Admin</option>
                            <option value="support">Support Staff</option>
                          </select>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <AdminStatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary hidden md:table-cell">
                        {item.lastLoginAt
                          ? formatDate(item.lastLoginAt, { withTime: true })
                          : "Never"}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {isOwner || isSelf || item.status === "invited" ? (
                          <span className="text-[12px] text-ink-muted">—</span>
                        ) : item.status === "active" ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateAdmin(item.id, { status: "inactive" })
                            }
                            className="text-[12px] font-medium text-[#DC2626] hover:underline"
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateAdmin(item.id, { status: "active" })
                            }
                            className="text-[12px] font-medium text-[#16A34A] hover:underline"
                          >
                            Reactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invite Modal */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#0B1F46]/50"
            onClick={() => setInviteOpen(false)}
          />
          <div className="relative z-10 gadaa-card w-full max-w-md p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-semibold text-ink">
                Invite Administrator
              </h2>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-subtle"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleInvite} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-ink">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={inviteForm.name}
                  onChange={(e) =>
                    setInviteForm({ ...inviteForm, name: e.target.value })
                  }
                  placeholder="Enter full name"
                  className="gadaa-input h-10 w-full px-3 text-[14px]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-ink">
                  Email address
                </label>
                <input
                  type="email"
                  required
                  value={inviteForm.email}
                  onChange={(e) =>
                    setInviteForm({ ...inviteForm, email: e.target.value })
                  }
                  placeholder="name@gadaadigital.com"
                  className="gadaa-input h-10 w-full px-3 text-[14px]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-ink">
                  Role
                </label>
                <select
                  value={inviteForm.role}
                  onChange={(e) =>
                    setInviteForm({ ...inviteForm, role: e.target.value })
                  }
                  className="gadaa-input h-10 w-full px-3 text-[14px]"
                >
                  <option value="support">Support Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="gadaa-btn-secondary px-4 py-2 text-[13px] font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviting}
                  className="gadaa-btn-primary inline-flex items-center gap-2 px-4 py-2 text-[13px] font-semibold"
                >
                  {inviting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Send invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
