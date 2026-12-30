import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Admin from "@/models/Admin.js";
import { requireApiAuth, serializeAdmin } from "@/lib/auth.js";
import { sanitizeString } from "@/lib/validation.js";
import { logActivity } from "@/lib/activity.js";

export async function GET() {
  const { auth, error } = await requireApiAuth("account.manage");
  if (error) return error;

  return NextResponse.json({
    admin: auth.admin,
    currentSessionId: auth.session.id,
  });
}

export async function PATCH(request) {
  const { auth, error } = await requireApiAuth("account.manage");
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  // Administrators cannot change their own role via account settings.
  if (body?.role !== undefined || body?.status !== undefined) {
    return NextResponse.json(
      { error: "You cannot modify your own role or account status." },
      { status: 403 }
    );
  }

  const name = sanitizeString(body?.name, 120);
  if (!name || name.length < 2) {
    return NextResponse.json(
      { error: "Display name must be at least 2 characters." },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const updated = await Admin.findByIdAndUpdate(
      auth.admin.id,
      { $set: { name } },
      { returnDocument: "after", runValidators: true }
    ).lean();

    await logActivity({
      actorAdminId: auth.admin.id,
      actorName: name,
      action: "admin.profile_updated",
      entityType: "admin",
      entityId: auth.admin.id,
      description: `${name} updated their display name`,
    });

    return NextResponse.json({ admin: serializeAdmin(updated) });
  } catch (err) {
    console.error("Account PATCH error:", err.message);
    return NextResponse.json(
      { error: "Unable to update profile." },
      { status: 500 }
    );
  }
}
