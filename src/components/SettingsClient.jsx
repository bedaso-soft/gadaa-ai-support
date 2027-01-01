"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Bot,
  Building2,
  Loader2,
  Palette,
  Save,
  Settings as SettingsIcon,
  Shield,
} from "lucide-react";
import { AlertBanner } from "./UIStates.jsx";

const TABS = [
  { key: "general", label: "General", icon: SettingsIcon },
  { key: "business", label: "Business Info", icon: Building2 },
  { key: "bot", label: "Bot Settings", icon: Bot },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "appearance", label: "Appearance", icon: Palette },
  { key: "security", label: "Security", icon: Shield },
];

export default function SettingsClient() {
  const [tab, setTab] = useState("general");
  const [data, setData] = useState(null);
  const [form, setForm] = useState({
    organizationName: "Gadaa Digital Solutions",
    productName: "Gadaa AI Support",
    timezone: "Africa/Addis_Ababa",
    dateFormat: "MMM d, yyyy",
    appearance: "light",
    notifications: {
      newLeadTelegram: true,
      leadUpdateTelegram: true,
    },
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Unable to load settings.");
        return;
      }
      setData(json);
      setForm({
        organizationName: json.general.organizationName,
        productName: json.general.productName,
        timezone: json.general.timezone,
        dateFormat: json.general.dateFormat,
        appearance: json.appearance || "light",
        notifications: {
          newLeadTelegram: json.notifications.newLeadTelegram,
          leadUpdateTelegram: json.notifications.leadUpdateTelegram,
        },
      });
    } catch {
      setError("Network error while loading settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSettings();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadSettings]);

  async function savePatch(payload, message = "Settings saved successfully.") {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Unable to save settings.");
        return;
      }
      setSuccess(message);
      if (payload.appearance) {
        const html = document.documentElement;
        if (payload.appearance === "dark") {
          html.setAttribute("data-theme", "dark");
        } else if (payload.appearance === "system") {
          const dark = window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
          html.setAttribute("data-theme", dark ? "dark" : "light");
        } else {
          html.setAttribute("data-theme", "light");
        }
      }
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  const canEdit = Boolean(data?.canEdit);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-ink">
          Settings
        </h1>
        <p className="mt-1 text-[14px] text-ink-secondary">
          Configure workspace preferences, view business information, and review security policies.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-line pb-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setTab(t.key);
                setError("");
                setSuccess("");
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors ${
                active
                  ? "bg-[#1769F5] text-white"
                  : "text-ink-secondary hover:bg-subtle hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}
      {success && <AlertBanner variant="success">{success}</AlertBanner>}
      {!loading && !canEdit && (
        <AlertBanner variant="info">
          You have read-only access to settings. Only the Owner can save changes.
        </AlertBanner>
      )}

      {loading ? (
        <div className="gadaa-card p-6 space-y-4">
          <div className="gadaa-skeleton h-6 w-44 rounded" />
          <div className="gadaa-skeleton h-10 w-full rounded-lg" />
          <div className="gadaa-skeleton h-10 w-full rounded-lg" />
        </div>
      ) : (
        <div className="gadaa-card p-5 sm:p-6 max-w-3xl">
          {tab === "general" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[16px] font-semibold text-ink">General Settings</h2>
                <p className="text-[13px] text-ink-secondary mt-0.5">
                  Core organization branding and regional formatting defaults.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-ink">
                    Organization name
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={form.organizationName}
                    onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
                    className="gadaa-input h-10 w-full px-3 text-[14px] disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-ink">
                    Product name
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={form.productName}
                    onChange={(e) => setForm({ ...form, productName: e.target.value })}
                    className="gadaa-input h-10 w-full px-3 text-[14px] disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-ink">
                    Timezone
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={form.timezone}
                    onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                    className="gadaa-input h-10 w-full px-3 text-[14px] disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-ink">
                    Date format
                  </label>
                  <select
                    disabled={!canEdit}
                    value={form.dateFormat}
                    onChange={(e) => setForm({ ...form, dateFormat: e.target.value })}
                    className="gadaa-input h-10 w-full px-3 text-[14px] disabled:opacity-70"
                  >
                    <option value="MMM d, yyyy">Dec 30, 2026</option>
                    <option value="yyyy-MM-dd">2026-12-30</option>
                    <option value="dd/MM/yyyy">30/12/2026</option>
                  </select>
                </div>
              </div>
              {canEdit && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    savePatch({
                      organizationName: form.organizationName,
                      productName: form.productName,
                      timezone: form.timezone,
                      dateFormat: form.dateFormat,
                    })
                  }
                  className="gadaa-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save general settings
                </button>
              )}
            </div>
          )}

          {tab === "business" && data?.business && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[16px] font-semibold text-ink">Business Information</h2>
                <p className="text-[13px] text-ink-secondary mt-0.5">
                  Source of truth loaded directly from <code className="rounded bg-subtle px-1.5 py-0.5 text-[12px]">src/data/business.js</code> (read-only).
                </p>
              </div>
              <dl className="space-y-4 text-[14px]">
                <div>
                  <dt className="text-[12px] font-medium text-ink-secondary">Business name</dt>
                  <dd className="mt-1 font-semibold text-ink">{data.business.name}</dd>
                </div>
                <div>
                  <dt className="text-[12px] font-medium text-ink-secondary">Description</dt>
                  <dd className="mt-1 text-ink leading-relaxed">{data.business.description}</dd>
                </div>
                <div>
                  <dt className="text-[12px] font-medium text-ink-secondary mb-2">
                    Service categories
                  </dt>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {data.business.services.map((srv) => (
                      <div
                        key={srv.name}
                        className="rounded-xl border border-line bg-page/60 p-3.5"
                      >
                        <div className="text-[13px] font-semibold text-ink">{srv.name}</div>
                        <p className="mt-1 text-[12px] text-ink-secondary leading-snug">
                          {srv.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-[12px] font-medium text-ink-secondary">
                      Human Support Telegram
                    </dt>
                    <dd className="mt-1 font-mono text-[13px] text-ink">
                      {data.business.contact.telegram || "Not provided"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] font-medium text-ink-secondary">Email</dt>
                    <dd className="mt-1 text-[13px] text-ink">
                      {data.business.contact.email || "Not provided"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] font-medium text-ink-secondary">Phone</dt>
                    <dd className="mt-1 text-[13px] text-ink">
                      {data.business.contact.phone || "Not provided"}
                      {data.business.contact.internationalPhone
                        ? ` (${data.business.contact.internationalPhone})`
                        : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] font-medium text-ink-secondary">Website</dt>
                    <dd className="mt-1 text-[13px] text-ink">
                      {data.business.contact.website ? (
                        <a
                          href={data.business.contact.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-brand hover:underline break-all"
                        >
                          {data.business.contact.website}
                        </a>
                      ) : (
                        "Not provided"
                      )}
                    </dd>
                  </div>
                </div>
                <div>
                  <dt className="text-[12px] font-medium text-ink-secondary">Pricing policy</dt>
                  <dd className="mt-1 text-ink">{data.business.policies.pricing}</dd>
                </div>
              </dl>
            </div>
          )}

          {tab === "bot" && data?.bot && (
            <div className="space-y-4">
              <div>
                <h2 className="text-[16px] font-semibold text-ink">Bot Settings</h2>
                <p className="text-[13px] text-ink-secondary mt-0.5">
                  Read-only runtime configuration. API keys and secrets are never displayed here.
                </p>
              </div>
              <div className="divide-y divide-line text-[13px]">
                <div className="flex justify-between py-3">
                  <span className="text-ink-secondary">Bot name</span>
                  <span className="font-medium text-ink">{data.bot.botName}</span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-ink-secondary">Telegram username</span>
                  <span className="font-mono text-ink">{data.bot.botUsername}</span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-ink-secondary">Groq model</span>
                  <span className="font-mono text-ink">{data.bot.groqModel}</span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-ink-secondary">AI context window</span>
                  <span className="font-medium text-ink">{data.bot.aiContextWindow} messages</span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-ink-secondary">Deployment mode</span>
                  <span className="font-medium text-ink">{data.bot.deploymentMode}</span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-ink-secondary">Telegram token configured</span>
                  <span className="font-medium text-ink">{data.bot.telegramConfigured ? "Yes" : "No"}</span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-ink-secondary">Groq API key configured</span>
                  <span className="font-medium text-ink">{data.bot.groqConfigured ? "Yes" : "No"}</span>
                </div>
              </div>
            </div>
          )}

          {tab === "notifications" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[16px] font-semibold text-ink">
                  Telegram Admin Notifications
                </h2>
                <p className="text-[13px] text-ink-secondary mt-0.5">
                  Connected directly to <code className="rounded bg-subtle px-1.5 py-0.5 text-[12px]">scripts/bot.js</code> lead alerts.
                </p>
              </div>
              {!data?.notifications?.adminChatConfigured && (
                <AlertBanner variant="warning">
                  <code>ADMIN_TELEGRAM_CHAT_ID</code> is not configured in environment variables.
                </AlertBanner>
              )}
              <div className="space-y-3">
                <label className="flex items-start justify-between gap-4 rounded-xl border border-line p-4 cursor-pointer">
                  <div>
                    <div className="text-[14px] font-medium text-ink">
                      New lead notifications
                    </div>
                    <p className="text-[12px] text-ink-secondary mt-0.5">
                      Send a Telegram alert when the AI assistant captures a new customer lead.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={form.notifications.newLeadTelegram}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        notifications: {
                          ...form.notifications,
                          newLeadTelegram: e.target.checked,
                        },
                      })
                    }
                    className="mt-1 h-4 w-4 accent-[#1769F5]"
                  />
                </label>

                <label className="flex items-start justify-between gap-4 rounded-xl border border-line p-4 cursor-pointer">
                  <div>
                    <div className="text-[14px] font-medium text-ink">
                      Lead update notifications
                    </div>
                    <p className="text-[12px] text-ink-secondary mt-0.5">
                      Send a Telegram alert when a customer provides new project details for an existing lead.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={form.notifications.leadUpdateTelegram}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        notifications: {
                          ...form.notifications,
                          leadUpdateTelegram: e.target.checked,
                        },
                      })
                    }
                    className="mt-1 h-4 w-4 accent-[#1769F5]"
                  />
                </label>
              </div>

              {canEdit && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => savePatch({ notifications: form.notifications })}
                  className="gadaa-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save notification preferences
                </button>
              )}
            </div>
          )}

          {tab === "appearance" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[16px] font-semibold text-ink">Appearance</h2>
                <p className="text-[13px] text-ink-secondary mt-0.5">
                  Choose the default color theme for the dashboard (default: Light mode).
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { key: "light", label: "Light mode", desc: "Clean bright SaaS surface" },
                  { key: "dark", label: "Dark mode", desc: "Deep navy low-light theme" },
                  { key: "system", label: "System", desc: "Follow OS preference" },
                ].map((opt) => {
                  const selected = form.appearance === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => setForm({ ...form, appearance: opt.key })}
                      className={`rounded-xl border p-4 text-left transition-colors ${
                        selected
                          ? "border-[#1769F5] bg-[#1769F5]/8"
                          : "border-line hover:bg-subtle"
                      } disabled:opacity-70`}
                    >
                      <div className="text-[14px] font-semibold text-ink">{opt.label}</div>
                      <div className="mt-1 text-[12px] text-ink-secondary">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>
              {canEdit && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => savePatch({ appearance: form.appearance })}
                  className="gadaa-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save appearance
                </button>
              )}
            </div>
          )}

          {tab === "security" && data?.security && (
            <div className="space-y-4">
              <div>
                <h2 className="text-[16px] font-semibold text-ink">Security Overview</h2>
                <p className="text-[13px] text-ink-secondary mt-0.5">
                  Authentication and session protection status.
                </p>
              </div>
              <div className="divide-y divide-line text-[13px]">
                <div className="flex justify-between py-3">
                  <span className="text-ink-secondary">Email &amp; password sign-in</span>
                  <span className="font-medium text-[#15803D]">Enabled (PBKDF2-SHA256)</span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-ink-secondary">Google sign-in</span>
                  <span className="font-medium text-ink">
                    {data.security.googleSignInConfigured
                      ? "Configured (allowlisted admins only)"
                      : "Not configured"}
                  </span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-ink-secondary">Public registration</span>
                  <span className="font-medium text-[#15803D]">Disabled</span>
                </div>
                <div className="flex justify-between py-3">
                  <span className="text-ink-secondary">Email delivery (invites/resets)</span>
                  <span className="font-medium text-ink">
                    {data.security.emailDeliveryConfigured ? "Configured" : "Not configured"}
                  </span>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <span className="text-ink-secondary shrink-0">Session cookies</span>
                  <span className="font-medium text-ink text-right">
                    {data.security.sessionCookiePolicy}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
