import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Admin from "@/models/Admin.js";
import { getAppBaseUrl, requireApiAuth } from "@/lib/auth.js";
import { generateSecureToken, sha256Hex } from "@/lib/crypto.js";
import { isEmailConfigured, sendEmail } from "@/lib/email.js";
import {
  isValidEmail,
  normalizeEmail,
  sanitizeString,
} from "@/lib/validation.js";
import { logActivity } from "@/lib/activity.js";

const INVITABLE_ROLES = ["admin", "support"];

export async function POST(request) {
  const { auth, error } = await requireApiAuth("admins.manage");
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const name = sanitizeString(body?.name, 120);
  const email = normalizeEmail(body?.email);
  const role = typeof body?.role === "string" ? body.role.trim() : "";

  if (!name || name.length < 2) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 });
  }
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
  }
  if (!INVITABLE_ROLES.includes(role)) {
    return NextResponse.json(
      { error: "Invited role must be either admin or support." },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    const existing = await Admin.findOne({ email }).lean();
    if (existing) {
      return NextResponse.json(
        { error: "An administrator account with that email already exists." },
        { status: 409 }
      );
    }

    const rawToken = await generateSecureToken(32);
    const tokenHash = await sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000); // 72 hours

    const invited = await Admin.create({
      name,
      email,
      role,
      status: "invited",
      invitedBy: auth.admin.id,
      invitedAt: new Date(),
      inviteTokenHash: tokenHash,
      inviteTokenExpiresAt: expiresAt,
      authProviders: [],
    });

    const inviteUrl = `${getAppBaseUrl(request)}/accept-invite?token=${encodeURIComponent(rawToken)}`;

    let emailSent = false;
    let emailMessage = "";

    if (isEmailConfigured()) {
      const result = await sendEmail({
        to: email,
        subject: "You're invited to Gadaa AI Support Dashboard",
        text: `Hello ${name},\n\n${auth.admin.name} invited you to join the Gadaa AI Support dashboard as ${role}.\n\nActivate your account using this link (expires in 72 hours):\n${inviteUrl}`,
        html: `<p>Hello ${name},</p><p>${auth.admin.name} invited you to join the <strong>Gadaa AI Support</strong> dashboard as <strong>${role}</strong>.</p><p><a href="${inviteUrl}">Accept invitation</a> (expires in 72 hours).</p>`,
      });
      emailSent = result.sent;
      emailMessage = result.sent
        ? "Invitation email sent successfully."
        : "Account created, but email delivery failed. Share the one-time setup link securely.";
    } else {
      emailMessage =
        "Email delivery is not configured on this server. Share the one-time invitation link below securely with the invitee.";
    }

    await logActivity({
      actorAdminId: auth.admin.id,
      actorName: auth.admin.name,
      action: "admin.invited",
      entityType: "admin",
      entityId: String(invited._id),
      description: `${auth.admin.name} invited ${name} (${email}) as ${role}`,
      metadata: { role, emailSent },
    });

    return NextResponse.json(
      {
        admin: {
          id: String(invited._id),
          name: invited.name,
          email: invited.email,
          role: invited.role,
          status: invited.status,
          invitedAt: invited.invitedAt,
        },
        emailSent,
        message: emailMessage,
        inviteUrl: emailSent ? null : inviteUrl,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Admin invite error:", err.message);
    return NextResponse.json(
      { error: "Unable to create invitation." },
      { status: 500 }
    );
  }
}
