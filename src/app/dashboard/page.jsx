"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Inbox,
  MessageSquare,
  RefreshCw,
  Users,
  XCircle,
} from "lucide-react";
import LeadsChart from "@/components/LeadsChart.jsx";
import { DemoBadge, HealthBadge, LeadStatusBadge } from "@/components/Badges.jsx";
import { AlertBanner, EmptyState, StatCardSkeleton, TableSkeleton } from "@/components/UIStates.jsx";
import { formatDate, formatRelativeTime } from "@/lib/format.js";

const RANGES = [
  { value: 7, label: "Last 7 days" },
  { value: 30, label: "Last 30 days" },
  { value: 90, label: "Last 90 days" },
];

export default function DashboardOverviewPage() {
  const [range, setRange] = useState(7);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchOverview = useCallback(async (selectedRange, isRangeChange = false) => {
    setError("");
    if (isRangeChange) setChartLoading(true);
    else setLoading(true);

    try {
      const res = await fetch(`/api/dashboard/overview?range=${selectedRange}`, {
        cache: "no-store",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Unable to load dashboard overview.");
        return;
      }
      setData(json);
    } catch {
      setError("Network error while loading dashboard data.");
    } finally {
      setLoading(false);
      setChartLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      fetchOverview(range, Boolean(data));
    }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const todayFormatted = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  const counts = data?.counts || { total: 0, new: 0, contacted: 0, closed: 0, conversations: 0 };
  const health = data?.health || { overall: "unknown", services: [] };

  const statCards = [
    {
      label: "Total Leads",
      value: counts.total,
      hint: "All recorded customer inquiries",
      icon: Users,
      iconBg: "bg-[#1769F5]/10 text-[#1769F5]",
    },
    {
      label: "New Leads",
      value: counts.new,
      hint: "Awaiting initial follow-up",
      icon: Clock,
      iconBg: "bg-[#D97706]/12 text-[#D97706]",
    },
    {
      label: "Contacted Leads",
      value: counts.contacted,
      hint: "Currently in discussion",
      icon: CheckCircle2,
      iconBg: "bg-[#16A34A]/12 text-[#16A34A]",
    },
    {
      label: "Closed Leads",
      value: counts.closed,
      hint: "Completed or closed opportunities",
      icon: XCircle,
      iconBg: "bg-[#64748B]/12 text-[#64748B]",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-ink">
            Welcome back!
          </h1>
          <p className="mt-1 text-[14px] text-ink-secondary">
            Here&apos;s what&apos;s happening with your Gadaa AI Support today.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-lg border border-line bg-card px-3 py-1.5 text-[12px] font-medium text-ink-secondary">
            {todayFormatted}
          </span>
          <div className="inline-flex items-center gap-2 rounded-lg border border-line bg-card px-3 py-1.5 text-[12px]">
            <span className="text-ink-secondary">System:</span>
            <HealthBadge status={health.overall} />
          </div>
          <button
            type="button"
            onClick={() => fetchOverview(range, false)}
            className="gadaa-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {/* 4 Primary lead stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
          : statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.label} className="gadaa-card p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] font-medium text-ink-secondary">
                      {card.label}
                    </span>
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.iconBg}`}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                  </div>
                  <div className="mt-3 text-[30px] font-bold tracking-tight text-ink leading-none">
                    {card.value}
                  </div>
                  <p className="mt-2 text-[12px] text-ink-muted">{card.hint}</p>
                </div>
              );
            })}
      </div>

      {/* Chart + Conversations count & Bot Health summary */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.7fr_1fr]">
        {/* Lead chart */}
        <section className="gadaa-card p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[16px] font-semibold text-ink">Leads Over Time</h2>
              <p className="text-[12px] text-ink-secondary mt-0.5">
                {data?.chartSummary
                  ? `${data.chartSummary.leadsInRange} leads created (${data.chartSummary.closedInRange} closed) in the last ${data.chartSummary.rangeDays} days`
                  : "Created and closed leads from MongoDB"}
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-line bg-subtle p-0.5 self-start">
              {RANGES.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRange(opt.value)}
                  className={`rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                    range === opt.value
                      ? "bg-[#1769F5] text-white shadow-sm"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <LeadsChart data={data?.chart || []} loading={loading || chartLoading} />
        </section>

        {/* Conversations card + Bot Health Summary */}
        <div className="space-y-5">
          <section className="gadaa-card p-5 flex items-center justify-between gap-4">
            <div>
              <span className="text-[13px] font-medium text-ink-secondary">
                Total Conversations
              </span>
              <div className="mt-2 text-[28px] font-bold tracking-tight text-ink leading-none">
                {loading ? "—" : counts.conversations}
              </div>
              <Link
                href="/dashboard/conversations"
                className="mt-2.5 inline-flex items-center gap-1 text-[12px] font-medium text-[#1769F5] hover:text-[#3B82F6]"
              >
                Inspect conversations
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#12366B]/10 text-[#12366B]">
              <MessageSquare className="h-6 w-6" />
            </div>
          </section>

          <section className="gadaa-card p-5">
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-ink">Bot Health Summary</h2>
              <Link
                href="/dashboard/system-status"
                className="text-[12px] font-medium text-[#1769F5] hover:text-[#3B82F6]"
              >
                Details
              </Link>
            </div>

            {loading ? (
              <div className="space-y-2.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="gadaa-skeleton h-9 w-full rounded-lg" />
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                {(health.services || []).map((service) => (
                  <div
                    key={service.key}
                    className="flex items-center justify-between rounded-lg border border-line bg-page/60 px-3 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Activity className="h-4 w-4 shrink-0 text-ink-muted" />
                      <span className="truncate text-[13px] font-medium text-ink">
                        {service.name}
                      </span>
                    </div>
                    <HealthBadge status={service.status} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Recent leads + Recent activity */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.45fr_1fr]">
        {/* Recent Leads */}
        <section className="gadaa-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-[16px] font-semibold text-ink">Recent Leads</h2>
            <Link
              href="/dashboard/leads"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1769F5] hover:text-[#3B82F6]"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <TableSkeleton rows={5} cols={4} />
          ) : !data?.recentLeads?.length ? (
            <EmptyState
              icon={Inbox}
              title="No leads yet"
              description="New customer inquiries detected by the Telegram AI assistant will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-line bg-subtle/60 text-[12px] font-medium text-ink-secondary">
                  <tr>
                    <th className="px-5 py-3">Business</th>
                    <th className="px-4 py-3 hidden sm:table-cell">Service</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 hidden md:table-cell">Date</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.recentLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-subtle/40 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-ink">
                            {lead.businessName || lead.customerName || "Unnamed Inquiry"}
                          </span>
                          {lead.isDemo && <DemoBadge />}
                        </div>
                        <div className="text-[12px] text-ink-secondary sm:hidden mt-0.5">
                          {lead.service}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary hidden sm:table-cell">
                        {lead.service}
                      </td>
                      <td className="px-4 py-3.5">
                        <LeadStatusBadge status={lead.status} />
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary hidden md:table-cell whitespace-nowrap">
                        {formatDate(lead.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/dashboard/leads/${lead.id}`}
                          className="font-medium text-[#1769F5] hover:text-[#3B82F6]"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Activity */}
        <section className="gadaa-card overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-[16px] font-semibold text-ink">Recent Activity</h2>
          </div>

          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="gadaa-skeleton h-10 w-full rounded-lg" />
              ))}
            </div>
          ) : !data?.recentActivities?.length ? (
            <EmptyState
              icon={Activity}
              title="No activity recorded yet"
              description="Lead updates, status changes, new conversations, and health checks are logged here."
            />
          ) : (
            <ul className="divide-y divide-line">
              {data.recentActivities.map((item) => (
                <li key={item.id} className="px-5 py-3.5 hover:bg-subtle/30 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[13px] text-ink leading-snug">{item.description}</p>
                    {item.isDemo && <DemoBadge />}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-ink-muted">
                    <span>{item.actorName || "System"}</span>
                    <span>•</span>
                    <span>{formatRelativeTime(item.timestamp)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
