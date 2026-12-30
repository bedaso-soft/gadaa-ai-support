import { connectDB } from "./mongodb.js";
import ActivityLog from "../models/ActivityLog.js";

const BLOCKED_KEYS = /password|token|secret|authorization|cookie|uri|apikey|api_key/i;

function sanitizeMetadata(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {};
  }

  const out = {};
  for (const [key, value] of Object.entries(input)) {
    if (BLOCKED_KEYS.test(key)) continue;
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean" ||
      value === null
    ) {
      out[key] = typeof value === "string" ? value.slice(0, 300) : value;
    } else if (Array.isArray(value)) {
      out[key] = value
        .slice(0, 10)
        .filter((item) => ["string", "number", "boolean"].includes(typeof item));
    }
  }
  return out;
}

export async function logActivity({
  actorAdminId = null,
  actorName = "System",
  action,
  entityType,
  entityId = "",
  description,
  metadata = {},
  isDemo = false,
}) {
  if (!action || !entityType || !description) return null;

  try {
    await connectDB();
    return await ActivityLog.create({
      actorAdminId: actorAdminId || null,
      actorName: String(actorName || "System").slice(0, 120),
      action: String(action).slice(0, 80),
      entityType: String(entityType).slice(0, 60),
      entityId: String(entityId || "").slice(0, 120),
      description: String(description).slice(0, 400),
      metadata: sanitizeMetadata(metadata),
      isDemo: Boolean(isDemo),
      timestamp: new Date(),
    });
  } catch (error) {
    console.warn("Activity log write failed:", error.message);
    return null;
  }
}
