"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  Inbox,
  MessageSquare,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { DemoBadge, LeadStatusBadge } from "@/components/Badges.jsx";
import { AlertBanner, EmptyState, TableSkeleton } from "@/components/UIStates.jsx";
import { formatDate, truncateText } from "@/lib/format.js";

const SERVICES = [
  "Website Development",
  "AI Chatbots",
  "Digital Marketing and Advertising",
  "SEO and Google Business Profile",
];

const STATUS_TABS = [
  { key: "", label: "All Leads", countKey: "all" },
  { key: "new", label: "New", countKey: "new" },
  { key: "contacted", label: "Contacted", countKey: "contacted" },
  { key: "closed", label: "Closed", countKey: "closed" },
];

export default function LeadsPage() {
  const [statusTab, setStatusTab] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [service, setService] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [leads, setLeads] = useState([]);
  const [counts, setCounts] = useState({ all: 0, new: 0, contacted: 0, closed: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({
      page: String(page),
      limit: "10",
      sort,
    });
    if (statusTab) params.set("status", statusTab);
    if (search) params.set("search", search);
    if (service) params.set("service", service);
    if (dateFilter) params.set("date", dateFilter);
    if (dateFilter === "custom") {
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);
    }

    try {
      const res = await fetch(`/api/leads?${params.toString()}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to load leads.");
        return;
      }
      setLeads(data.items || []);
      setCounts(data.counts || { all: 0, new: 0, contacted: 0, closed: 0 });
      setPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch {
      setError("Network error while loading leads.");
    } finally {
      setLoading(false);
    }
  }, [page, sort, statusTab, search, service, dateFilter, fromDate, toDate]);

  useEffect(() => {
    const id = setTimeout(() => {
      fetchLeads();
    }, 0);
    return () => clearTimeout(id);
  }, [fetchLeads]);

  const clearFilters = () => {
    setStatusTab("");
    setSearchInput("");
    setSearch("");
    setService("");
    setDateFilter("");
    setFromDate("");
    setToDate("");
    setSort("newest");
    setPage(1);
  };

  const hasActiveFilters = Boolean(search || service || dateFilter || fromDate || toDate || statusTab);

  const filterControls = (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
      <select
        value={service}
        onChange={(e) => {
          setService(e.target.value);
          setPage(1);
        }}
        className="gadaa-input h-10 px-3 text-[13px]"
        aria-label="Filter by service"
      >
        <option value="">All services</option>
        {SERVICES.map((srv) => (
          <option key={srv} value={srv}>
            {srv}
          </option>
        ))}
      </select>

      <select
        value={dateFilter}
        onChange={(e) => {
          setDateFilter(e.target.value);
          setPage(1);
        }}
        className="gadaa-input h-10 px-3 text-[13px]"
        aria-label="Filter by date"
      >
        <option value="">All dates</option>
        <option value="today">Today</option>
        <option value="7d">Last 7 days</option>
        <option value="30d">Last 30 days</option>
        <option value="custom">Custom range</option>
      </select>

      {dateFilter === "custom" && (
        <>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="gadaa-input h-10 px-3 text-[13px]"
            aria-label="From date"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="gadaa-input h-10 px-3 text-[13px]"
            aria-label="To date"
          />
        </>
      )}

      <select
        value={sort}
        onChange={(e) => {
          setSort(e.target.value);
          setPage(1);
        }}
        className="gadaa-input h-10 px-3 text-[13px]"
        aria-label="Sort leads"
      >
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
        <option value="updated">Recently updated</option>
      </select>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearFilters}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-ink-secondary hover:bg-subtle hover:text-ink"
        >
          <X className="h-3.5 w-3.5" />
          Reset
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-ink">
          Leads Management
        </h1>
        <p className="mt-1 text-[14px] text-ink-secondary">
          Manage customer inquiries and project opportunities.
        </p>
      </div>

      {/* Status tabs */}
      <div className="flex flex-wrap gap-2 border-b border-line pb-3">
        {STATUS_TABS.map((tab) => {
          const active = statusTab === tab.key;
          return (
            <button
              key={tab.key || "all"}
              type="button"
              onClick={() => {
                setStatusTab(tab.key);
                setPage(1);
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors ${
                active
                  ? "bg-[#1769F5] text-white shadow-sm"
                  : "border border-line bg-card text-ink-secondary hover:bg-subtle hover:text-ink"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                  active ? "bg-white/20 text-white" : "bg-subtle text-ink-secondary"
                }`}
              >
                {counts[tab.countKey] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search + Filters */}
      <div className="gadaa-card p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search business, customer, chat ID, service, or requirements..."
              className="gadaa-input h-10 w-full pl-9 pr-3 text-[13px]"
            />
          </div>
          <button
            type="button"
            onClick={() => setFilterDrawerOpen(true)}
            className="gadaa-btn-secondary inline-flex h-10 items-center gap-2 px-3 text-[13px] font-medium md:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        </div>

        <div className="hidden md:block">{filterControls}</div>
      </div>

      {/* Mobile filter drawer */}
      {filterDrawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-[#0B1F46]/45"
            onClick={() => setFilterDrawerOpen(false)}
          />
          <div className="fixed inset-x-0 bottom-0 rounded-t-2xl border-t border-line bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                <Filter className="h-4 w-4 text-[#1769F5]" />
                Filter Leads
              </div>
              <button
                type="button"
                onClick={() => setFilterDrawerOpen(false)}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-subtle"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterControls}
            <button
              type="button"
              onClick={() => setFilterDrawerOpen(false)}
              className="gadaa-btn-primary h-10 w-full text-[14px] font-semibold"
            >
              Apply filters
            </button>
          </div>
        </div>
      )}

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {/* Leads table (desktop/tablet) + cards (mobile) */}
      <div className="gadaa-card overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : leads.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No matching leads found"
            description={
              hasActiveFilters
                ? "Try adjusting your search query or clearing active filters."
                : "Leads captured from Telegram customer inquiries will appear here."
            }
            action={
              hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="gadaa-btn-secondary px-4 py-2 text-[13px] font-medium"
                >
                  Clear filters
                </button>
              ) : null
            }
          />
        ) : (
          <>
            {/* Desktop / Tablet table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-line bg-subtle/60 text-[12px] font-medium text-ink-secondary">
                  <tr>
                    <th className="px-5 py-3">Business</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3 hidden lg:table-cell">Requirements</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 hidden xl:table-cell">Created</th>
                    <th className="px-4 py-3 hidden xl:table-cell">Updated</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {leads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-subtle/35 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/dashboard/leads/${lead.id}`}
                            className="font-semibold text-ink hover:text-[#1769F5]"
                          >
                            {lead.businessName || "Not provided"}
                          </Link>
                          {lead.isDemo && <DemoBadge />}
                        </div>
                        <div className="text-[11px] text-ink-muted mt-0.5 font-mono">
                          {lead.chatId}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary">
                        {lead.customerName || "Not provided"}
                      </td>
                      <td className="px-4 py-3.5 text-ink">{lead.service}</td>
                      <td className="px-4 py-3.5 text-ink-secondary max-w-[260px] hidden lg:table-cell">
                        {truncateText(lead.requirements, 78)}
                      </td>
                      <td className="px-4 py-3.5">
                        <LeadStatusBadge status={lead.status} />
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary whitespace-nowrap hidden xl:table-cell">
                        {formatDate(lead.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-ink-secondary whitespace-nowrap hidden xl:table-cell">
                        {formatDate(lead.updatedAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <Link
                            href={`/dashboard/leads/${lead.id}`}
                            className="font-medium text-[#1769F5] hover:text-[#3B82F6]"
                          >
                            View details
                          </Link>
                          <Link
                            href={`/dashboard/conversations/${encodeURIComponent(lead.chatId)}`}
                            title="View related conversation"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-secondary hover:bg-subtle hover:text-[#1769F5]"
                          >
                            <MessageSquare className="h-4 w-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-line md:hidden">
              {leads.map((lead) => (
                <div key={lead.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/dashboard/leads/${lead.id}`}
                          className="truncate text-[15px] font-semibold text-ink"
                        >
                          {lead.businessName || "Not provided"}
                        </Link>
                        {lead.isDemo && <DemoBadge />}
                      </div>
                      <p className="text-[12px] text-ink-secondary mt-0.5">{lead.service}</p>
                    </div>
                    <LeadStatusBadge status={lead.status} />
                  </div>

                  <p className="text-[13px] text-ink-secondary leading-snug">
                    {truncateText(lead.requirements, 110)}
                  </p>

                  <div className="flex items-center justify-between pt-1 text-[12px] text-ink-muted">
                    <span>Created {formatDate(lead.createdAt)}</span>
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/dashboard/conversations/${encodeURIComponent(lead.chatId)}`}
                        className="font-medium text-ink-secondary hover:text-[#1769F5]"
                      >
                        Chat
                      </Link>
                      <Link
                        href={`/dashboard/leads/${lead.id}`}
                        className="font-semibold text-[#1769F5]"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-line px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] text-ink-secondary">
                Showing{" "}
                <span className="font-semibold text-ink">
                  {(pagination.page - 1) * pagination.limit + 1}–
                  {Math.min(pagination.page * pagination.limit, pagination.total)}
                </span>{" "}
                of <span className="font-semibold text-ink">{pagination.total}</span> leads
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="gadaa-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-medium disabled:opacity-50"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <span className="text-[12px] text-ink-secondary px-1">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="gadaa-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-medium disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
