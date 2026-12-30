import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Admin from "@/models/Admin.js";
import { hashPassword, sha256Hex } from "@/lib/crypto.js";
import { revokeAllAdminSessions } from "@/lib/auth.js";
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
      { error: "Invalid or missing password reset token." },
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
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: now },
      status: "active",
    });

    if (!admin) {
      return NextResponse.json(
        { error: "This reset link is invalid or has expired." },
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
          passwordResetTokenHash: null,
          passwordResetExpiresAt: null,
        },
      }
    );

    await revokeAllAdminSessions(admin._id);

    await logActivity({
      actorAdminId: admin._id,
      actorName: admin.name,
      action: "admin.password_changed",
      entityType: "admin",
      entityId: String(admin._id),
      description: `${admin.name} reset their password via recovery link`,
    });

    return NextResponse.json({
      ok: true,
      message: "Password updated successfully. You can now sign in.",
    });
  } catch (error) {
    console.error("Reset password error:", error.message);
    return NextResponse.json(
      { error: "Unable to reset password right now." },
      { status: 500 }
    );
  }
}
