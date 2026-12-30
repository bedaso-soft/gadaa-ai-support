"use client";

import { useCallback, useEffect, useState } from "react";
import { Bot, Cpu, Database, RefreshCw, Send } from "lucide-react";
import { HealthBadge } from "./Badges.jsx";
import { AlertBanner } from "./UIStates.jsx";
import { formatDate } from "@/lib/format.js";

const SERVICE_ICONS = {
  telegram: Send,
  groq: Cpu,
  mongodb: Database,
  bot: Bot,
};

function DetailRow({ label, value, mono = false }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 border-b border-line last:border-b-0 text-[13px]">
      <span className="text-ink-secondary shrink-0">{label}</span>
      <span
        className={`text-right text-ink break-words ${mono ? "font-mono text-[12px]" : "font-medium"}`}
      >
        {value || "—"}
      </span>
    </div>
  );
}

export default function SystemStatusClient() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchStatus = useCallback(async (forceRefresh = false) => {
    setError("");
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await fetch(
        `/api/system-status${forceRefresh ? "?refresh=1" : ""}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to fetch system status.");
        return;
      }
      setHealth(data);
    } catch {
      setError("Network error while running health checks.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStatus(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchStatus]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-ink">
            System Status
          </h1>
          <p className="mt-1 text-[14px] text-ink-secondary">
            Live server-side health checks for Telegram, Groq AI, MongoDB, and the Bot Service.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchStatus(true)}
          disabled={refreshing || loading}
          className="gadaa-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-semibold"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Checking services..." : "Refresh health"}
        </button>
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {health && (
        <div className="gadaa-card p-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="text-[14px] font-semibold text-ink">Overall status</span>
            <HealthBadge status={health.overall} />
          </div>
          <p className="text-[12px] text-ink-secondary">
            Last checked: {formatDate(health.checkedAt, { withTime: true })}
            {health.cached ? " (cached)" : ""}
          </p>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="gadaa-card p-6 space-y-4">
              <div className="gadaa-skeleton h-6 w-36 rounded" />
              <div className="gadaa-skeleton h-28 w-full rounded-lg" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {(health?.services || []).map((service) => {
            const Icon = SERVICE_ICONS[service.key] || Bot;
            const d = service.details || {};
            return (
              <section key={service.key} className="gadaa-card p-5 sm:p-6 flex flex-col">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-subtle text-[#12366B]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-[16px] font-semibold text-ink">{service.name}</h2>
                      {typeof service.latencyMs === "number" && (
                        <p className="text-[11px] text-ink-muted">
                          Response time: {service.latencyMs} ms
                        </p>
                      )}
                    </div>
                  </div>
                  <HealthBadge status={service.status} />
                </div>

                <div className="flex-1">
                  {service.key === "telegram" && (
                    <>
                      <DetailRow label="Bot name" value={d.botName} />
                      <DetailRow label="Bot username" value={d.botUsername} mono />
                      <DetailRow label="Connection mode" value={d.webhookStatus} />
                      <DetailRow
                        label="Last received update"
                        value={d.lastReceivedUpdate ? formatDate(d.lastReceivedUpdate, { withTime: true }) : "No recent update"}
                      />
                      <DetailRow
                        label="Last successful check"
                        value={d.lastSuccessfulCheck ? formatDate(d.lastSuccessfulCheck, { withTime: true }) : "Never"}
                      />
                    </>
                  )}

                  {service.key === "groq" && (
                    <>
                      <DetailRow label="API connectivity" value={d.connectivity} />
                      <DetailRow label="Model name" value={d.modelName} mono />
                      <DetailRow
                        label="Last successful response"
                        value={d.lastSuccessfulResponse ? formatDate(d.lastSuccessfulResponse, { withTime: true }) : "No recorded response"}
                      />
                    </>
                  )}

                  {service.key === "mongodb" && (
                    <>
                      <DetailRow label="Connection status" value={d.connectionStatus} />
                      <DetailRow label="Ping result" value={d.pingResult} />
                      <DetailRow label="Database" value={d.databaseName} mono />
                      <DetailRow
                        label="Last successful connection"
                        value={d.lastSuccessfulConnection ? formatDate(d.lastSuccessfulConnection, { withTime: true }) : "Never"}
                      />
                    </>
                  )}

                  {service.key === "bot" && (
                    <>
                      <DetailRow label="Deployment mode" value={d.deploymentMode} />
                      <DetailRow label="Configuration" value={d.endpointOrConfig} mono />
                      <DetailRow
                        label="Last processed update"
                        value={d.lastProcessedUpdate ? formatDate(d.lastProcessedUpdate, { withTime: true }) : "No processed update yet"}
                      />
                      <DetailRow
                        label="Recent processing failures"
                        value={String(d.recentProcessingFailures ?? 0)}
                      />
                    </>
                  )}
                </div>

                {d.lastError && (
                  <AlertBanner variant="error" className="mt-4 text-[12px]">
                    {d.lastError}
                  </AlertBanner>
                )}
              </section>
            );
          })}
        </div>
      )}

      <div className="gadaa-card p-5 text-[13px] text-ink-secondary leading-relaxed">
        <strong className="text-ink">Note on deployment mode:</strong> The bot currently runs in{" "}
        <span className="font-medium text-ink">long-polling mode</span> via{" "}
        <code className="rounded bg-subtle px-1.5 py-0.5 text-[12px]">scripts/bot.js</code>. Health checks never expose API keys, tokens, or database connection strings, and are briefly cached for 30 seconds to avoid unnecessary provider calls.
      </div>
    </div>
  );
}
