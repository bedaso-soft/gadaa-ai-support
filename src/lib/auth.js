import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { connectDB } from "./mongodb.js";
import Admin from "../models/Admin.js";
import Session from "../models/Session.js";
import { generateSecureToken, sha256Hex } from "./crypto.js";
import { hasPermission } from "./permissions.js";
import { getClientIp } from "./rate-limit.js";

export const SESSION_COOKIE_NAME = "gadaa_session";
export const OAUTH_STATE_COOKIE_NAME = "gadaa_oauth_state";

const SHORT_SESSION_MS = 24 * 60 * 60 * 1000; // 24 hours
const REMEMBER_SESSION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function getAppBaseUrl(request = null) {
  const configured = process.env.APP_URL;
  if (configured && /^https?:\/\//.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  if (request) {
    const url = new URL(request.url);
    return `${url.protocol}//${url.host}`;
  }
  return "http://localhost:3000";
}

export function getGoogleOAuthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID || "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
  return {
    configured: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
  };
}

export function getSessionCookieOptions(expiresAt) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  };
}

export function clearSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}

export function serializeAdmin(admin) {
  if (!admin) return null;
  return {
    id: String(admin._id),
    name: admin.name,
    email: admin.email,
    role: admin.role,
    status: admin.status,
    authProviders: Array.isArray(admin.authProviders) ? admin.authProviders : [],
    avatarUrl: admin.avatarUrl || null,
    lastLoginAt: admin.lastLoginAt || null,
    lastLoginMethod: admin.lastLoginMethod || null,
    createdAt: admin.createdAt || null,
  };
}

export async function createSession({
  adminId,
  loginMethod = "password",
  rememberMe = false,
  request = null,
}) {
  await connectDB();

  const token = await generateSecureToken(32);
  const tokenHash = await sha256Hex(token);
  const durationMs = rememberMe ? REMEMBER_SESSION_MS : SHORT_SESSION_MS;
  const expiresAt = new Date(Date.now() + durationMs);

  const userAgent = request?.headers?.get("user-agent")?.slice(0, 300) || "";
  const ipAddress = getClientIp(request);

  const session = await Session.create({
    adminId,
    tokenHash,
    userAgent,
    ipAddress,
    loginMethod,
    rememberMe: Boolean(rememberMe),
    lastActiveAt: new Date(),
    expiresAt,
    revokedAt: null,
  });

  await Admin.updateOne(
    { _id: adminId },
    {
      $set: {
        lastLoginAt: new Date(),
        lastLoginMethod: loginMethod,
      },
    }
  );

  return { token, session, expiresAt };
}

export async function getCurrentSession() {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken || rawToken.length < 32) {
      return null;
    }

    await connectDB();

    const tokenHash = await sha256Hex(rawToken);
    const now = new Date();

    const session = await Session.findOne({
      tokenHash,
      revokedAt: null,
      expiresAt: { $gt: now },
    }).lean();

    if (!session) return null;

    const admin = await Admin.findById(session.adminId).lean();
    if (!admin || admin.status !== "active") {
      await Session.updateOne(
        { _id: session._id },
        { $set: { revokedAt: now } }
      );
      return null;
    }

    // Throttle lastActiveAt writes to once per 5 minutes
    const lastActiveMs = session.lastActiveAt ? new Date(session.lastActiveAt).getTime() : 0;
    if (now.getTime() - lastActiveMs > 5 * 60 * 1000) {
      Session.updateOne(
        { _id: session._id },
        { $set: { lastActiveAt: now } }
      ).catch(() => {});
    }

    return {
      admin: serializeAdmin(admin),
      adminDoc: admin,
      session: {
        id: String(session._id),
        loginMethod: session.loginMethod,
        rememberMe: Boolean(session.rememberMe),
        userAgent: session.userAgent || "",
        ipAddress: session.ipAddress || "",
        createdAt: session.createdAt,
        lastActiveAt: session.lastActiveAt,
        expiresAt: session.expiresAt,
      },
    };
  } catch (error) {
    console.warn("Session lookup failed:", error.message);
    return null;
  }
}

export async function requireApiAuth(permission = null) {
  const auth = await getCurrentSession();
  if (!auth) {
    return {
      auth: null,
      error: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  if (permission && !hasPermission(auth.admin.role, permission)) {
    return {
      auth: null,
      error: NextResponse.json(
        { error: "You do not have permission to perform this action." },
        { status: 403 }
      ),
    };
  }

  return { auth, error: null };
}

export async function revokeCurrentSession() {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return false;

    await connectDB();
    const tokenHash = await sha256Hex(rawToken);
    await Session.updateOne(
      { tokenHash, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    return true;
  } catch {
    return false;
  }
}

export async function revokeAllAdminSessions(adminId, exceptSessionId = null) {
  await connectDB();
  const filter = {
    adminId,
    revokedAt: null,
  };
  if (exceptSessionId) {
    filter._id = { $ne: exceptSessionId };
  }
  const result = await Session.updateMany(filter, {
    $set: { revokedAt: new Date() },
  });
  return result.modifiedCount || 0;
}
