"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bot,
  ExternalLink,
  Loader2,
  MessageSquare,
  Search,
  User,
} from "lucide-react";
import { DemoBadge, LeadStatusBadge } from "@/components/Badges.jsx";
import { AlertBanner, EmptyState } from "@/components/UIStates.jsx";
import {
  formatDate,
  formatDisplayName,
  formatRelativeTime,
  formatTime,
} from "@/lib/format.js";

const DATE_FILTERS = [
  { value: "all", label: "All conversations" },
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
];

export default function ConversationsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedChatId, setSelectedChatId] = useState(null);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ date: dateFilter, limit: "30" });
    if (search) params.set("search", search);

    try {
      const res = await fetch(`/api/conversations?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to load conversations.");
        return;
      }
      const list = data.items || [];
      setConversations(list);
      if (list.length > 0) {
        setSelectedChatId((prev) => prev || list[0].chatId);
      }
    } catch {
      setError("Network error while loading conversations.");
    } finally {
      setLoading(false);
    }
  }, [dateFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchList();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchList]);

  useEffect(() => {
    if (!selectedChatId) return;
    let active = true;

    async function loadDetail() {
      setDetailLoading(true);
      setDetailError("");
      try {
        const res = await fetch(
          `/api/conversations/${encodeURIComponent(selectedChatId)}?limit=40`,
          { cache: "no-store" }
        );
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setDetailError(data.error || "Unable to load conversation.");
          return;
        }
        setDetail(data);
      } catch {
        if (active) setDetailError("Network error while loading messages.");
      } finally {
        if (active) setDetailLoading(false);
      }
    }

    loadDetail();
    return () => {
      active = false;
    };
  }, [selectedChatId]);

  function handleSelectConversation(chatId) {
    setSelectedChatId(chatId);
    setMobileShowDetail(true);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-ink">
          Conversations
        </h1>
        <p className="mt-1 text-[14px] text-ink-secondary">
          Read-only archive of customer interactions with Gadaa AI Support.
        </p>
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      <div className="gadaa-card overflow-hidden grid grid-cols-1 lg:grid-cols-[360px_1fr] min-h-[600px]">
        {/* Conversation list pane */}
        <section
          className={`flex flex-col border-b lg:border-b-0 lg:border-r border-line ${
            mobileShowDetail ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="border-b border-line p-3.5 space-y-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search chat ID, name, or username..."
                className="gadaa-input h-9 w-full pl-9 pr-3 text-[13px]"
              />
            </div>

            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="gadaa-input h-9 w-full px-3 text-[13px]"
              aria-label="Filter conversations by date"
            >
              {DATE_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-line max-h-[560px]">
            {loading ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="gadaa-skeleton h-16 w-full rounded-lg" />
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No conversations found"
                description="Customer chats from Telegram will appear here."
              />
            ) : (
              conversations.map((conv) => {
                const active = conv.chatId === selectedChatId;
                const displayName = formatDisplayName(conv);
                return (
                  <button
                    key={conv.chatId}
                    type="button"
                    onClick={() => handleSelectConversation(conv.chatId)}
                    className={`w-full text-left px-4 py-3.5 transition-colors hover:bg-subtle/60 ${
                      active ? "bg-[#1769F5]/8 border-l-3 border-l-[#1769F5]" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex items-center gap-1.5">
                        <span className="truncate text-[13px] font-semibold text-ink">
                          {displayName}
                        </span>
                        {conv.isDemo && <DemoBadge />}
                      </div>
                      <span className="shrink-0 text-[11px] text-ink-muted">
                        {formatRelativeTime(conv.lastActivityAt)}
                      </span>
                    </div>

                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-ink-muted">
                      {conv.username && <span>@{conv.username.replace(/^@/, "")}</span>}
                      <span className="font-mono">{conv.chatId}</span>
                    </div>

                    <p className="mt-1.5 line-clamp-2 text-[12px] text-ink-secondary leading-snug">
                      {conv.lastMessagePreview || "No messages archived yet"}
                    </p>

                    {conv.leads?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <LeadStatusBadge status={conv.leads[0].status} />
                        <span className="rounded-full bg-subtle px-2 py-0.5 text-[11px] text-ink-secondary">
                          {conv.leads[0].service}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Read-only conversation detail pane */}
        <section
          className={`flex flex-col min-w-0 ${
            !mobileShowDetail ? "hidden lg:flex" : "flex"
          }`}
        >
          {!selectedChatId ? (
            <div className="flex-1 flex items-center justify-center">
              <EmptyState
                icon={MessageSquare}
                title="Select a conversation"
                description="Choose a customer thread from the list to inspect its messages."
              />
            </div>
          ) : detailLoading ? (
            <div className="flex-1 flex items-center justify-center p-12 text-ink-secondary gap-2 text-[13px]">
              <Loader2 className="h-4 w-4 animate-spin text-[#1769F5]" />
              Loading conversation...
            </div>
          ) : detailError ? (
            <div className="p-6">
              <AlertBanner variant="error">{detailError}</AlertBanner>
            </div>
          ) : detail?.conversation ? (
            <>
              {/* Conversation Header */}
              <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowDetail(false)}
                    className="rounded-lg p-1.5 text-ink-secondary hover:bg-subtle lg:hidden"
                    aria-label="Back to conversation list"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-[16px] font-semibold text-ink">
                        {formatDisplayName(detail.conversation)}
                      </h2>
                      {detail.conversation.isDemo && <DemoBadge />}
                    </div>
                    <p className="text-[12px] text-ink-secondary">
                      Telegram ID:{" "}
                      <span className="font-mono text-ink">{detail.conversation.chatId}</span>
                      {" • "}
                      {detail.conversation.messageCount} messages
                    </p>
                  </div>
                </div>

                <Link
                  href={`/dashboard/conversations/${encodeURIComponent(detail.conversation.chatId)}`}
                  className="gadaa-btn-secondary inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[12px] font-medium shrink-0"
                >
                  Full archive
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Related Lead banner */}
              {detail.relatedLeads?.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-b border-line bg-subtle/40 px-5 py-2.5 text-[12px]">
                  <span className="font-medium text-ink-secondary">Related lead:</span>
                  {detail.relatedLeads.map((lead) => (
                    <Link
                      key={lead.id}
                      href={`/dashboard/leads/${lead.id}`}
                      className="inline-flex items-center gap-2 rounded-lg border border-line bg-card px-2.5 py-1 hover:border-[#1769F5]/50"
                    >
                      <span className="font-medium text-ink">
                        {lead.businessName || lead.service}
                      </span>
                      <LeadStatusBadge status={lead.status} />
                    </Link>
                  ))}
                </div>
              )}

              {/* Messages (read-only) */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 max-h-[480px] bg-page/40">
                {detail.messages?.length === 0 ? (
                  <EmptyState
                    icon={MessageSquare}
                    title="No messages archived"
                    description="No individual messages have been stored for this conversation yet."
                  />
                ) : (
                  detail.messages.map((msg) => {
                    const isAssistant = msg.role === "assistant";
                    return (
                      <div
                        key={msg.id}
                        className={`flex gap-2.5 ${isAssistant ? "justify-end" : "justify-start"}`}
                      >
                        {!isAssistant && (
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-subtle border border-line text-ink-secondary mt-0.5">
                            <User className="h-3.5 w-3.5" />
                          </div>
                        )}

                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed border ${
                            isAssistant
                              ? "rounded-tr-sm border-[#1769F5]/20 bg-[#1769F5]/10 text-ink"
                              : "rounded-tl-sm border-line bg-card text-ink"
                          }`}
                        >
                          <div className="mb-1 flex items-center gap-2 text-[11px] text-ink-muted">
                            <span className="font-medium text-ink-secondary">
                              {isAssistant ? "Gadaa AI Assistant" : "Customer"}
                            </span>
                            <span>•</span>
                            <span>{formatTime(msg.timestamp)}</span>
                          </div>
                          <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                        </div>

                        {isAssistant && (
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#12366B] text-white mt-0.5">
                            <Bot className="h-3.5 w-3.5" />
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="border-t border-line bg-card px-5 py-2.5 text-[12px] text-ink-muted">
                Read-only view • Last activity:{" "}
                {formatDate(detail.conversation.lastActivityAt, { withTime: true })}
              </div>
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
