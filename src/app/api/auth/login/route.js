import { NextResponse } from "next/server";
import { classifyMongoError, connectDB } from "@/lib/mongodb.js";
import Admin from "@/models/Admin.js";
import { verifyPassword } from "@/lib/crypto.js";
import {
  SESSION_COOKIE_NAME,
  createSession,
  getSessionCookieOptions,
  serializeAdmin,
} from "@/lib/auth.js";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit.js";
import { isValidEmail, normalizeEmail } from "@/lib/validation.js";
import { logActivity } from "@/lib/activity.js";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const email = normalizeEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password : "";
  const rememberMe = Boolean(body?.rememberMe);

  if (!isValidEmail(email) || !password) {
    return NextResponse.json(
      { error: "Please enter a valid email address and password." },
      { status: 400 }
    );
  }

  try {
    // Establish DB connection once before rate limiting and admin lookup (avoids stacked timeouts).
    await connectDB();

    const ip = getClientIp(request);
    const [ipLimit, emailLimit] = await Promise.all([
      checkRateLimit({
        namespace: "login_ip",
        identifier: ip,
        maxRequests: 15,
        windowSeconds: 900,
      }),
      checkRateLimit({
        namespace: "login_email",
        identifier: email,
        maxRequests: 8,
        windowSeconds: 900,
      }),
    ]);

    if (!ipLimit.allowed || !emailLimit.allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait a few minutes and try again." },
        { status: 429 }
      );
    }

    const admin = await Admin.findOne({ email }).select("+passwordHash");

    if (!admin || !admin.passwordHash) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (admin.status === "inactive") {
      return NextResponse.json(
        { error: "This administrator account has been deactivated." },
        { status: 403 }
      );
    }

    if (admin.status === "invited") {
      return NextResponse.json(
        { error: "Please accept your administrator invitation before signing in." },
        { status: 403 }
      );
    }

    const passwordValid = await verifyPassword(password, admin.passwordHash);
    if (!passwordValid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const { token, expiresAt } = await createSession({
      adminId: admin._id,
      loginMethod: "password",
      rememberMe,
      request,
    });

    await logActivity({
      actorAdminId: admin._id,
      actorName: admin.name,
      action: "admin.login",
      entityType: "admin",
      entityId: String(admin._id),
      description: `${admin.name} signed in using email and password`,
      metadata: { method: "password" },
    });

    const response = NextResponse.json({
      admin: serializeAdmin(admin),
    });

    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(expiresAt)
    );

    return response;
  } catch (error) {
    const classified = classifyMongoError(error);
    console.error("Login error:", classified.code);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again shortly." },
      { status: 500 }
    );
  }
}
