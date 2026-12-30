import { connectDB } from "./mongodb.js";
import RateLimit from "../models/RateLimit.js";
import { sha256Hex } from "./crypto.js";

/**
 * MongoDB-backed fixed-window rate limiter.
 * Returns { allowed, remaining, retryAfterSeconds }.
 */
export async function checkRateLimit({
  namespace,
  identifier,
  maxRequests = 10,
  windowSeconds = 900,
}) {
  const safeId = await sha256Hex(`${namespace}:${String(identifier || "unknown")}`);
  const key = `rl:${namespace}:${safeId.slice(0, 32)}`;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + windowSeconds * 1000);

  try {
    await connectDB();

    // Reset expired record if TTL cleanup hasn't run yet
    await RateLimit.deleteOne({ key, expiresAt: { $lte: now } });

    const doc = await RateLimit.findOneAndUpdate(
      { key },
      {
        $inc: { count: 1 },
        $setOnInsert: { expiresAt },
      },
      { upsert: true, returnDocument: "after" }
    ).lean();

    const count = doc?.count || 1;
    const remaining = Math.max(0, maxRequests - count);
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil(((doc?.expiresAt ? new Date(doc.expiresAt).getTime() : expiresAt.getTime()) - now.getTime()) / 1000)
    );

    return {
      allowed: count <= maxRequests,
      remaining,
      retryAfterSeconds,
    };
  } catch (error) {
    console.warn("Rate limit check degraded:", error.message);
    return { allowed: true, remaining: maxRequests, retryAfterSeconds: 0 };
  }
}

export function getClientIp(request) {
  if (!request?.headers) return "unknown";
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim().slice(0, 64);
  }
  const realIp = request.headers.get("x-real-ip") || request.headers.get("cf-connecting-ip");
  if (realIp) return realIp.trim().slice(0, 64);
  return "unknown";
}
