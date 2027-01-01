import mongoose from "mongoose";
import { classifyMongoError, connectDB } from "./mongodb.js";
import { getAppSettings, updateBotTelemetry } from "./settings.js";

const CACHE_TTL_MS = 30 * 1000; // 30 seconds brief cache

async function checkMongoDB() {
  const started = Date.now();
  try {
    await connectDB();
    const ping = await mongoose.connection.db.admin().ping();
    const latencyMs = Date.now() - started;
    const ok = ping?.ok === 1;
    const checkedAt = new Date().toISOString();

    return {
      key: "mongodb",
      name: "MongoDB",
      status: ok ? "healthy" : "warning",
      latencyMs,
      details: {
        connectionStatus: ok ? "Connected" : "Degraded",
        pingResult: ok ? `OK (${latencyMs} ms)` : "Unexpected response",
        databaseName: mongoose.connection.name || "Unknown",
        lastSuccessfulConnection: checkedAt,
        lastError: "",
      },
      checkedAt,
    };
  } catch (error) {
    const classified = classifyMongoError(error);
    return {
      key: "mongodb",
      name: "MongoDB",
      status: "error",
      latencyMs: Date.now() - started,
      details: {
        connectionStatus: "Disconnected",
        pingResult: "Failed",
        databaseName: "Unavailable",
        lastSuccessfulConnection: null,
        lastError: classified.safeMessage,
      },
      checkedAt: new Date().toISOString(),
    };
  }
}

async function checkTelegram(telemetry) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const checkedAt = new Date().toISOString();

  if (!token) {
    return {
      key: "telegram",
      name: "Telegram",
      status: "error",
      latencyMs: null,
      details: {
        botName: telemetry?.botName || "Not configured",
        botUsername: telemetry?.botUsername || "Not configured",
        webhookStatus: "Unavailable (missing token)",
        lastReceivedUpdate: telemetry?.lastTelegramUpdateAt || null,
        lastSuccessfulCheck: null,
        lastError: "TELEGRAM_BOT_TOKEN is not configured on the server.",
      },
      checkedAt,
    };
  }

  const started = Date.now();
  try {
    const meRes = await fetch(`https://api.telegram.org/bot${token}/getMe`, {
      method: "GET",
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });

    const latencyMs = Date.now() - started;

    if (!meRes.ok) {
      return {
        key: "telegram",
        name: "Telegram",
        status: "error",
        latencyMs,
        details: {
          botName: telemetry?.botName || "Unknown",
          botUsername: telemetry?.botUsername || "Unknown",
          webhookStatus: "Check failed",
          lastReceivedUpdate: telemetry?.lastTelegramUpdateAt || null,
          lastSuccessfulCheck: telemetry?.lastTelegramCheckAt || null,
          lastError: `Telegram API returned HTTP ${meRes.status}.`,
        },
        checkedAt,
      };
    }

    const meData = await meRes.json();
    const botInfo = meData?.result || {};

    let webhookStatus = "Long polling (local mode)";
    try {
      const whRes = await fetch(`https://api.telegram.org/bot${token}/getWebhookInfo`, {
        method: "GET",
        signal: AbortSignal.timeout(5000),
        cache: "no-store",
      });
      if (whRes.ok) {
        const whData = await whRes.json();
        const url = whData?.result?.url;
        if (url) {
          webhookStatus = "Webhook configured";
        } else {
          webhookStatus = "Not set (long polling active)";
        }
      }
    } catch {
      webhookStatus = "Polling mode (webhook check skipped)";
    }

    return {
      key: "telegram",
      name: "Telegram",
      status: "healthy",
      latencyMs,
      details: {
        botName: botInfo.first_name || "Gadaa Bot",
        botUsername: botInfo.username ? `@${botInfo.username}` : "Unknown",
        webhookStatus,
        lastReceivedUpdate: telemetry?.lastTelegramUpdateAt || null,
        lastSuccessfulCheck: checkedAt,
        lastError: "",
      },
      checkedAt,
    };
  } catch {
    return {
      key: "telegram",
      name: "Telegram",
      status: "error",
      latencyMs: Date.now() - started,
      details: {
        botName: telemetry?.botName || "Unknown",
        botUsername: telemetry?.botUsername || "Unknown",
        webhookStatus: "Unreachable",
        lastReceivedUpdate: telemetry?.lastTelegramUpdateAt || null,
        lastSuccessfulCheck: telemetry?.lastTelegramCheckAt || null,
        lastError: "Telegram Bot API request timed out or could not connect.",
      },
      checkedAt,
    };
  }
}

async function checkGroqAI(telemetry) {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
  const checkedAt = new Date().toISOString();

  if (!apiKey) {
    return {
      key: "groq",
      name: "Groq AI",
      status: "error",
      latencyMs: null,
      details: {
        connectivity: "Not configured",
        modelName: model,
        lastSuccessfulResponse: telemetry?.lastGroqSuccessAt || null,
        lastError: "GROQ_API_KEY is not configured on the server.",
      },
      checkedAt,
    };
  }

  const started = Date.now();
  try {
    const res = await fetch("https://api.groq.com/openai/v1/models", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });

    const latencyMs = Date.now() - started;

    if (!res.ok) {
      return {
        key: "groq",
        name: "Groq AI",
        status: "error",
        latencyMs,
        details: {
          connectivity: `HTTP ${res.status}`,
          modelName: model,
          lastSuccessfulResponse: telemetry?.lastGroqSuccessAt || null,
          lastError: `Groq API returned HTTP ${res.status}.`,
        },
        checkedAt,
      };
    }

    const data = await res.json();
    const models = Array.isArray(data?.data) ? data.data : [];
    const modelAvailable = models.some((m) => m?.id === model);

    return {
      key: "groq",
      name: "Groq AI",
      status: modelAvailable ? "healthy" : "warning",
      latencyMs,
      details: {
        connectivity: modelAvailable
          ? `Connected (${latencyMs} ms)`
          : "Connected (model not confirmed)",
        modelName: model,
        lastSuccessfulResponse: telemetry?.lastGroqSuccessAt || null,
        lastError: modelAvailable
          ? telemetry?.lastGroqError || ""
          : `Configured model "${model}" was not listed by Groq API.`,
      },
      checkedAt,
    };
  } catch {
    return {
      key: "groq",
      name: "Groq AI",
      status: "error",
      latencyMs: Date.now() - started,
      details: {
        connectivity: "Unreachable",
        modelName: model,
        lastSuccessfulResponse: telemetry?.lastGroqSuccessAt || null,
        lastError: "Groq API request timed out or could not connect.",
      },
      checkedAt,
    };
  }
}

function checkBotService(telemetry, telegramResult) {
  const mode = telemetry?.mode || "polling";
  const lastProcessed = telemetry?.lastProcessedUpdateAt
    ? new Date(telemetry.lastProcessedUpdateAt)
    : null;
  const recentFailures = telemetry?.recentFailureCount || 0;
  const lastError = telemetry?.lastProcessedError || "";

  let status = "unknown";
  if (recentFailures > 5) {
    status = "error";
  } else if (recentFailures > 0 || lastError) {
    status = "warning";
  } else if (lastProcessed) {
    const hoursSince = (Date.now() - lastProcessed.getTime()) / (1000 * 60 * 60);
    status = hoursSince <= 72 ? "healthy" : "unknown";
  } else if (telegramResult?.status === "error") {
    status = "error";
  }

  return {
    key: "bot",
    name: "Bot Service",
    status,
    latencyMs: null,
    details: {
      deploymentMode: mode === "webhook" ? "Webhook" : "Long Polling",
      endpointOrConfig:
        mode === "webhook"
          ? "/api/telegram/webhook"
          : "scripts/bot.js (long polling)",
      lastProcessedUpdate: lastProcessed ? lastProcessed.toISOString() : null,
      recentProcessingFailures: recentFailures,
      lastError,
    },
    checkedAt: new Date().toISOString(),
  };
}

export async function getSystemHealth({ forceRefresh = false } = {}) {
  let settings = null;
  try {
    settings = await getAppSettings();
  } catch {
    settings = null;
  }

  const telemetry = settings?.botTelemetry || {};
  const cachedAt = telemetry?.cachedHealthAt ? new Date(telemetry.cachedHealthAt).getTime() : 0;

  if (!forceRefresh && telemetry?.cachedHealth && Date.now() - cachedAt < CACHE_TTL_MS) {
    return {
      ...telemetry.cachedHealth,
      cached: true,
    };
  }

  const [mongodb, telegram, groq] = await Promise.all([
    checkMongoDB(),
    checkTelegram(telemetry),
    checkGroqAI(telemetry),
  ]);

  const bot = checkBotService(telemetry, telegram);
  const services = [telegram, groq, mongodb, bot];

  const statuses = services.map((s) => s.status);
  let overall = "healthy";
  if (statuses.includes("error")) overall = "error";
  else if (statuses.includes("warning")) overall = "warning";
  else if (statuses.every((s) => s === "unknown")) overall = "unknown";
  else if (statuses.includes("unknown")) overall = "warning";

  const payload = {
    overall,
    services,
    checkedAt: new Date().toISOString(),
    cached: false,
  };

  if (mongodb.status === "healthy") {
    await updateBotTelemetry({
      botName: telegram.details?.botName !== "Unknown" ? telegram.details.botName : telemetry.botName || "",
      botUsername: telegram.details?.botUsername !== "Unknown" ? telegram.details.botUsername : telemetry.botUsername || "",
      lastTelegramCheckAt: telegram.status === "healthy" ? new Date() : telemetry.lastTelegramCheckAt || null,
      lastTelegramError: telegram.details?.lastError || "",
      lastGroqCheckAt: groq.status === "healthy" ? new Date() : telemetry.lastGroqCheckAt || null,
      lastGroqError: groq.details?.lastError || "",
      lastMongoCheckAt: new Date(),
      lastMongoError: "",
      cachedHealth: payload,
      cachedHealthAt: new Date(),
    });
  }

  return payload;
}
