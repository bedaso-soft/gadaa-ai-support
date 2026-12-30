import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Admin from "@/models/Admin.js";
import { hashPassword, verifyPassword } from "@/lib/crypto.js";
import { requireApiAuth, revokeAllAdminSessions } from "@/lib/auth.js";
import { validatePasswordStrength } from "@/lib/validation.js";
import { logActivity } from "@/lib/activity.js";

export async function POST(request) {
  const { auth, error } = await requireApiAuth("account.manage");
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";

  const strengthError = validatePasswordStrength(newPassword);
  if (strengthError) {
    return NextResponse.json({ error: strengthError }, { status: 400 });
  }

  try {
    await connectDB();
    const admin = await Admin.findById(auth.admin.id).select("+passwordHash");
    if (!admin) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    if (admin.passwordHash) {
      if (!currentPassword) {
        return NextResponse.json(
          { error: "Please enter your current password." },
          { status: 400 }
        );
      }
      const valid = await verifyPassword(currentPassword, admin.passwordHash);
      if (!valid) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 401 }
        );
      }
    }

    const passwordHash = await hashPassword(newPassword);
    const providers = new Set(Array.isArray(admin.authProviders) ? admin.authProviders : []);
    providers.add("password");

    await Admin.updateOne(
      { _id: admin._id },
      {
        $set: {
          passwordHash,
          authProviders: Array.from(providers),
        },
      }
    );

    const revokedOthers = await revokeAllAdminSessions(admin._id, auth.session.id);

    await logActivity({
      actorAdminId: admin._id,
      actorName: admin.name,
      action: "admin.password_changed",
      entityType: "admin",
      entityId: String(admin._id),
      description: `${admin.name} changed their password`,
      metadata: { revokedOtherSessions: revokedOthers },
    });

    return NextResponse.json({
      ok: true,
      revokedOtherSessions: revokedOthers,
    });
  } catch (err) {
    console.error("Password change error:", err.message);
    return NextResponse.json(
      { error: "Unable to change password right now." },
      { status: 500 }
    );
  }
}
