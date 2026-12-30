import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Admin from "@/models/Admin.js";
import { hashPassword, sha256Hex } from "@/lib/crypto.js";
import {
  SESSION_COOKIE_NAME,
  createSession,
  getSessionCookieOptions,
  serializeAdmin,
} from "@/lib/auth.js";
import { validatePasswordStrength } from "@/lib/validation.js";
import { logActivity } from "@/lib/activity.js";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const rawToken = typeof body?.token === "string" ? body.token.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!rawToken || rawToken.length < 32) {
    return NextResponse.json(
      { error: "Invalid or missing invitation token." },
      { status: 400 }
    );
  }

  const passwordError = validatePasswordStrength(password);
  if (passwordError) {
    return NextResponse.json({ error: passwordError }, { status: 400 });
  }

  try {
    await connectDB();
    const tokenHash = await sha256Hex(rawToken);
    const now = new Date();

    const admin = await Admin.findOne({
      inviteTokenHash: tokenHash,
      inviteTokenExpiresAt: { $gt: now },
      status: "invited",
    });

    if (!admin) {
      return NextResponse.json(
        { error: "This invitation link is invalid or has expired." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);
    const providers = new Set(Array.isArray(admin.authProviders) ? admin.authProviders : []);
    providers.add("password");

    await Admin.updateOne(
      { _id: admin._id },
      {
        $set: {
          passwordHash,
          authProviders: Array.from(providers),
          status: "active",
          activatedAt: now,
          inviteTokenHash: null,
          inviteTokenExpiresAt: null,
        },
      }
    );

    const updated = await Admin.findById(admin._id).lean();
    const { token, expiresAt } = await createSession({
      adminId: admin._id,
      loginMethod: "invite",
      rememberMe: false,
      request,
    });

    await logActivity({
      actorAdminId: admin._id,
      actorName: admin.name,
      action: "admin.activated",
      entityType: "admin",
      entityId: String(admin._id),
      description: `${admin.name} accepted their invitation and activated their account`,
    });

    const response = NextResponse.json({ admin: serializeAdmin(updated) });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(expiresAt)
    );
    return response;
  } catch (error) {
    console.error("Accept invite error:", error.message);
    return NextResponse.json(
      { error: "Unable to accept invitation right now." },
      { status: 500 }
    );
  }
}
