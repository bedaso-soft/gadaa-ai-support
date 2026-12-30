"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, MessageSquare, Save } from "lucide-react";
import { DemoBadge, LeadStatusBadge } from "@/components/Badges.jsx";
import { AlertBanner } from "@/components/UIStates.jsx";
import { formatDate } from "@/lib/format.js";

export default function LeadDetailsPage({ params }) {
  const { id } = use(params);
  const [lead, setLead] = useState(null);
  const [conversation, setConversation] = useState(null);
  const [statusValue, setStatusValue] = useState("new");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadLead = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/leads/${encodeURIComponent(id)}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to load lead details.");
        return;
      }
      setLead(data.lead);
      setConversation(data.conversation);
      setStatusValue(data.lead.status);
    } catch {
      setError("Network error while loading lead details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadLead();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadLead]);

  async function handleStatusSave() {
    if (!lead || statusValue === lead.status) return;
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/leads/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: statusValue }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to update lead status.");
        return;
      }
      setLead(data.lead);
      setSuccess("Lead status updated and recorded in the activity log.");
    } catch {
      setError("Network error while updating lead status.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="gadaa-skeleton h-8 w-40 rounded" />
        <div className="gadaa-card p-6 space-y-4">
          <div className="gadaa-skeleton h-7 w-64 rounded" />
          <div className="gadaa-skeleton h-20 w-full rounded" />
        </div>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/leads"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1769F5] hover:text-[#3B82F6]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Leads
        </Link>
        <AlertBanner variant="error">{error || "Lead not found."}</AlertBanner>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/dashboard/leads"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1769F5] hover:text-[#3B82F6]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Leads
        </Link>
      </div>

      {/* Header */}
      <div className="gadaa-card p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] sm:text-[26px] font-bold tracking-tight text-ink">
              {lead.businessName || "Not provided"}
            </h1>
            <LeadStatusBadge status={lead.status} />
            {lead.isDemo && <DemoBadge />}
          </div>
          <p className="text-[14px] text-ink-secondary">
            {lead.service} • Created {formatDate(lead.createdAt, { withTime: true })}
          </p>
        </div>

        <Link
          href={`/dashboard/conversations/${encodeURIComponent(lead.chatId)}`}
          className="gadaa-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-semibold shrink-0"
        >
          <MessageSquare className="h-4 w-4" />
          View conversation
        </Link>
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}
      {success && <AlertBanner variant="success">{success}</AlertBanner>}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
        {/* Project & Customer Information */}
        <div className="space-y-5">
          <section className="gadaa-card p-5 sm:p-6">
            <h2 className="text-[16px] font-semibold text-ink mb-4">
              Project Information
            </h2>
            <dl className="space-y-4 text-[14px]">
              <div>
                <dt className="text-[12px] font-medium text-ink-secondary">Service</dt>
                <dd className="mt-1 font-medium text-ink">{lead.service}</dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium text-ink-secondary">
                  Project requirements
                </dt>
                <dd className="mt-1.5 whitespace-pre-wrap rounded-xl border border-line bg-page/60 p-4 text-[14px] leading-relaxed text-ink">
                  {lead.requirements || "Not provided"}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
                <div>
                  <dt className="text-[12px] font-medium text-ink-secondary">Created date</dt>
                  <dd className="mt-1 text-ink">
                    {formatDate(lead.createdAt, { withTime: true })}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] font-medium text-ink-secondary">Last updated</dt>
                  <dd className="mt-1 text-ink">
                    {formatDate(lead.updatedAt, { withTime: true })}
                    {lead.lastUpdatedByName && (
                      <span className="block text-[12px] text-ink-muted">
                        by {lead.lastUpdatedByName}
                      </span>
                    )}
                  </dd>
                </div>
              </div>
            </dl>
          </section>

          <section className="gadaa-card p-5 sm:p-6">
            <h2 className="text-[16px] font-semibold text-ink mb-4">
              Customer Information
            </h2>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-[14px]">
              <div>
                <dt className="text-[12px] font-medium text-ink-secondary">Business name</dt>
                <dd className="mt-1 font-medium text-ink">
                  {lead.businessName || "Not provided"}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium text-ink-secondary">Customer name</dt>
                <dd className="mt-1 text-ink">{lead.customerName || "Not provided"}</dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium text-ink-secondary">Contact</dt>
                <dd className="mt-1 text-ink">{lead.contact || "Not provided"}</dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium text-ink-secondary">Telegram Chat ID</dt>
                <dd className="mt-1 font-mono text-[13px] text-ink">{lead.chatId}</dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Status Management & Related Conversation */}
        <div className="space-y-5">
          <section className="gadaa-card p-5 sm:p-6 space-y-4">
            <h2 className="text-[16px] font-semibold text-ink">Status Management</h2>
            <p className="text-[13px] text-ink-secondary">
              Update the progress of this inquiry. Every change is logged with your administrator name.
            </p>
            <div>
              <label
                htmlFor="lead-status"
                className="mb-1.5 block text-[12px] font-medium text-ink"
              >
                Current status
              </label>
              <select
                id="lead-status"
                value={statusValue}
                onChange={(e) => setStatusValue(e.target.value)}
                className="gadaa-input h-10 w-full px-3 text-[14px]"
              >
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <button
              type="button"
              disabled={saving || statusValue === lead.status}
              onClick={handleStatusSave}
              className="gadaa-btn-primary inline-flex h-10 w-full items-center justify-center gap-2 text-[13px] font-semibold"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save status
                </>
              )}
            </button>
          </section>

          <section className="gadaa-card p-5 sm:p-6 space-y-3">
            <h2 className="text-[16px] font-semibold text-ink">Related Conversation</h2>
            {conversation ? (
              <div className="space-y-2 text-[13px]">
                <p className="text-ink-secondary">
                  {conversation.messageCount} archived message
                  {conversation.messageCount === 1 ? "" : "s"}
                  {conversation.username ? ` • @${conversation.username}` : ""}
                </p>
                <p className="text-[12px] text-ink-muted">
                  Last activity: {formatDate(conversation.lastActivityAt, { withTime: true })}
                </p>
                <Link
                  href={`/dashboard/conversations/${encodeURIComponent(lead.chatId)}`}
                  className="gadaa-btn-secondary mt-2 inline-flex w-full items-center justify-center gap-2 px-3 py-2 text-[13px] font-medium"
                >
                  <MessageSquare className="h-4 w-4" />
                  Open full archive
                </Link>
              </div>
            ) : (
              <p className="text-[13px] text-ink-secondary">
                No conversation archive found for chat ID{" "}
                <span className="font-mono text-ink">{lead.chatId}</span>.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
