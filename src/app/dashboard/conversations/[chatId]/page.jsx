"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bot, History, Loader2, MessageSquare, User } from "lucide-react";
import { DemoBadge, LeadStatusBadge } from "@/components/Badges.jsx";
import { AlertBanner, EmptyState } from "@/components/UIStates.jsx";
import { formatDate, formatDisplayName } from "@/lib/format.js";

export default function ConversationArchivePage({ params }) {
  const { chatId: rawChatId } = use(params);
  let chatId = String(rawChatId || "");
  try {
    chatId = decodeURIComponent(chatId);
  } catch {
    // Keep raw value if URL component is malformed
  }

  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [relatedLeads, setRelatedLeads] = useState([]);
  const [servicesDiscussed, setServicesDiscussed] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [nextBefore, setNextBefore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/conversations/${encodeURIComponent(chatId)}?limit=40`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to load conversation archive.");
        return;
      }
      setConversation(data.conversation);
      setMessages(data.messages || []);
      setRelatedLeads(data.relatedLeads || []);
      setServicesDiscussed(data.servicesDiscussed || []);
      setHasMore(Boolean(data.hasMore));
      setNextBefore(data.nextBefore || null);
    } catch {
      setError("Network error while loading conversation archive.");
    } finally {
      setLoading(false);
    }
  }, [chatId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadInitial();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadInitial]);

  async function loadOlderMessages() {
    if (!nextBefore || loadingMore) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        limit: "40",
        before: nextBefore,
      });
      const res = await fetch(
        `/api/conversations/${encodeURIComponent(chatId)}?${params.toString()}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMessages((prev) => [...(data.messages || []), ...prev]);
        setHasMore(Boolean(data.hasMore));
        setNextBefore(data.nextBefore || null);
      }
    } finally {
      setLoadingMore(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="gadaa-skeleton h-6 w-44 rounded" />
        <div className="gadaa-card p-6 space-y-4">
          <div className="gadaa-skeleton h-8 w-64 rounded" />
          <div className="gadaa-skeleton h-48 w-full rounded" />
        </div>
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/conversations"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1769F5] hover:text-[#3B82F6]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Conversations
        </Link>
        <AlertBanner variant="error">{error || "Conversation not found."}</AlertBanner>
      </div>
    );
  }

  const clearedAtMs = conversation.contextClearedAt
    ? new Date(conversation.contextClearedAt).getTime()
    : null;

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/dashboard/conversations"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1769F5] hover:text-[#3B82F6]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Conversations
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px]">
        {/* Full archived message timeline */}
        <section className="gadaa-card overflow-hidden flex flex-col">
          <div className="border-b border-line px-5 py-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[20px] font-bold tracking-tight text-ink">
                  {formatDisplayName(conversation)}
                </h1>
                {conversation.isDemo && <DemoBadge />}
              </div>
              <p className="text-[12px] text-ink-secondary mt-0.5">
                Full archived history • {conversation.messageCount} message
                {conversation.messageCount === 1 ? "" : "s"} • Read-only
              </p>
            </div>
            <span className="rounded-full border border-line bg-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary">
              AI context window: latest 12
            </span>
          </div>

          {clearedAtMs && (
            <div className="border-b border-line bg-[#D97706]/8 px-5 py-2.5 text-[12px] text-[#B45309] flex items-center gap-2">
              <History className="h-4 w-4 shrink-0" />
              <span>
                Active AI context was cleared on{" "}
                <strong>{formatDate(conversation.contextClearedAt, { withTime: true })}</strong>.
                Earlier messages remain preserved in this archive.
              </span>
            </div>
          )}

          <div className="flex-1 p-4 sm:p-6 space-y-4 bg-page/40">
            {hasMore && (
              <div className="flex justify-center pb-2">
                <button
                  type="button"
                  onClick={loadOlderMessages}
                  disabled={loadingMore}
                  className="gadaa-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-[12px] font-medium"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Loading older messages...
                    </>
                  ) : (
                    "Load older messages"
                  )}
                </button>
              </div>
            )}

            {messages.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No messages archived"
                description="Historical messages will appear here once received."
              />
            ) : (
              messages.map((msg) => {
                const isAssistant = msg.role === "assistant";
                const beforeClear =
                  clearedAtMs && new Date(msg.timestamp).getTime() <= clearedAtMs;

                return (
                  <div
                    key={msg.id}
                    className={`flex gap-2.5 ${isAssistant ? "justify-end" : "justify-start"}`}
                  >
                    {!isAssistant && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-subtle text-ink-secondary mt-0.5">
                        <User className="h-4 w-4" />
                      </div>
                    )}

                    <div
                      className={`max-w-[82%] rounded-2xl border px-4 py-3 text-[14px] leading-relaxed ${
                        isAssistant
                          ? "rounded-tr-sm border-[#1769F5]/20 bg-[#1769F5]/10 text-ink"
                          : "rounded-tl-sm border-line bg-card text-ink"
                      } ${beforeClear ? "opacity-80" : ""}`}
                    >
                      <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
                        <span className="font-semibold text-ink-secondary">
                          {isAssistant ? "AI Assistant" : "Customer"}
                        </span>
                        <span>•</span>
                        <span>{formatDate(msg.timestamp, { withTime: true })}</span>
                        {beforeClear && (
                          <span className="rounded bg-subtle px-1.5 py-0.5 text-[10px]">
                            Archived only
                          </span>
                        )}
                      </div>
                      <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    </div>

                    {isAssistant && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#12366B] text-white mt-0.5">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Customer Profile & Related Records */}
        <aside className="space-y-5">
          <section className="gadaa-card p-5">
            <h2 className="text-[15px] font-semibold text-ink mb-3.5">
              Customer Profile
            </h2>
            <dl className="space-y-3 text-[13px]">
              <div>
                <dt className="text-[11px] font-medium text-ink-secondary">Telegram Chat ID</dt>
                <dd className="mt-0.5 font-mono text-ink">{conversation.chatId}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-ink-secondary">Username</dt>
                <dd className="mt-0.5 text-ink">
                  {conversation.username ? `@${conversation.username.replace(/^@/, "")}` : "Not provided"}
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-[11px] font-medium text-ink-secondary">First name</dt>
                  <dd className="mt-0.5 text-ink">{conversation.firstName || "Not provided"}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-ink-secondary">Last name</dt>
                  <dd className="mt-0.5 text-ink">{conversation.lastName || "Not provided"}</dd>
                </div>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-ink-secondary">Created</dt>
                <dd className="mt-0.5 text-ink">
                  {formatDate(conversation.createdAt, { withTime: true })}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-ink-secondary">Last activity</dt>
                <dd className="mt-0.5 text-ink">
                  {formatDate(conversation.lastActivityAt, { withTime: true })}
                </dd>
              </div>
            </dl>
          </section>

          <section className="gadaa-card p-5 space-y-3">
            <h2 className="text-[15px] font-semibold text-ink">Associated Leads</h2>
            {relatedLeads.length === 0 ? (
              <p className="text-[13px] text-ink-secondary">
                No lead records linked to this conversation.
              </p>
            ) : (
              <div className="space-y-2.5">
                {relatedLeads.map((lead) => (
                  <Link
                    key={lead.id}
                    href={`/dashboard/leads/${lead.id}`}
                    className="block rounded-xl border border-line bg-page/50 p-3 transition-colors hover:border-[#1769F5]/45"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-semibold text-ink">
                        {lead.businessName || "Unnamed inquiry"}
                      </span>
                      <LeadStatusBadge status={lead.status} />
                    </div>
                    <p className="mt-1 text-[12px] text-ink-secondary">{lead.service}</p>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {servicesDiscussed.length > 0 && (
            <section className="gadaa-card p-5 space-y-2.5">
              <h2 className="text-[15px] font-semibold text-ink">Services Discussed</h2>
              <div className="flex flex-wrap gap-2">
                {servicesDiscussed.map((srv) => (
                  <span
                    key={srv}
                    className="rounded-lg border border-line bg-subtle px-2.5 py-1 text-[12px] text-ink"
                  >
                    {srv}
                  </span>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
