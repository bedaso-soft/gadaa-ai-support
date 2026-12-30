import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Admin from "@/models/Admin.js";
import { generateSecureToken, sha256Hex } from "@/lib/crypto.js";
import { getAppBaseUrl } from "@/lib/auth.js";
import { isEmailConfigured, sendEmail } from "@/lib/email.js";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit.js";
import { isValidEmail, normalizeEmail } from "@/lib/validation.js";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const email = normalizeEmail(body?.email);
  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const ip = getClientIp(request);
  const limit = await checkRateLimit({
    namespace: "forgot_password",
    identifier: `${ip}:${email}`,
    maxRequests: 5,
    windowSeconds: 900,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many recovery requests. Please wait before trying again." },
      { status: 429 }
    );
  }

  // Honestly report when email delivery is NOT configured
  if (!isEmailConfigured()) {
    return NextResponse.json(
      {
        error:
          "Password recovery email delivery is not configured on this server yet. Please contact the Owner administrator or configure RESEND_API_KEY and EMAIL_FROM.",
        emailConfigured: false,
      },
      { status: 503 }
    );
  }

  try {
    await connectDB();

    const admin = await Admin.findOne({ email, status: "active" });

    if (admin) {
      const rawToken = await generateSecureToken(32);
      const tokenHash = await sha256Hex(rawToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await Admin.updateOne(
        { _id: admin._id },
        {
          $set: {
            passwordResetTokenHash: tokenHash,
            passwordResetExpiresAt: expiresAt,
          },
        }
      );

      const resetUrl = `${getAppBaseUrl(request)}/reset-password?token=${encodeURIComponent(rawToken)}`;

      const result = await sendEmail({
        to: admin.email,
        subject: "Reset your Gadaa AI Support password",
        text: `Hello ${admin.name},\n\nUse the link below to reset your Gadaa AI Support password. This link expires in 1 hour:\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
        html: `<p>Hello ${admin.name},</p><p>Use the link below to reset your Gadaa AI Support dashboard password. This link expires in 1 hour:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>If you did not request this, you can safely ignore this email.</p>`,
      });

      if (!result.sent) {
        return NextResponse.json(
          { error: "Unable to send the recovery email right now. Please try again later." },
          { status: 502 }
        );
      }
    }

    // Do not leak whether an email address exists
    return NextResponse.json({
      ok: true,
      emailConfigured: true,
      message:
        "If an active administrator account matches that email, a password recovery link has been sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error.message);
    return NextResponse.json(
      { error: "Unable to process your request right now." },
      { status: 500 }
    );
  }
}
