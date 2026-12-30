import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Admin from "@/models/Admin.js";
import { requireApiAuth, revokeAllAdminSessions } from "@/lib/auth.js";
import { isValidObjectId } from "@/lib/validation.js";
import { logActivity } from "@/lib/activity.js";

const MANAGEABLE_ROLES = ["admin", "support"];
const MANAGEABLE_STATUSES = ["active", "inactive"];

export async function PATCH(request, context) {
  const { auth, error } = await requireApiAuth("admins.manage");
  if (error) return error;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid administrator ID." }, { status: 400 });
  }

  if (id === auth.admin.id) {
    return NextResponse.json(
      { error: "You cannot change your own role or deactivate your own account." },
      { status: 403 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  try {
    await connectDB();
    const target = await Admin.findById(id).lean();
    if (!target) {
      return NextResponse.json({ error: "Administrator not found." }, { status: 404 });
    }

    if (target.role === "owner") {
      return NextResponse.json(
        { error: "The Owner account cannot be modified or deactivated." },
        { status: 403 }
      );
    }

    const update = {};
    const events = [];

    if (body.role !== undefined) {
      if (!MANAGEABLE_ROLES.includes(body.role)) {
        return NextResponse.json(
          { error: "Role must be admin or support." },
          { status: 400 }
        );
      }
      if (body.role !== target.role) {
        update.role = body.role;
        events.push({
          action: "admin.role_changed",
          description: `${auth.admin.name} changed ${target.name}'s role (${target.role} → ${body.role})`,
        });
      }
    }

    if (body.status !== undefined) {
      if (!MANAGEABLE_STATUSES.includes(body.status)) {
        return NextResponse.json(
          { error: "Status must be active or inactive." },
          { status: 400 }
        );
      }
      if (target.status === "invited" && body.status === "active") {
        return NextResponse.json(
          { error: "Invited accounts must accept their invitation before activation." },
          { status: 400 }
        );
      }
      if (body.status !== target.status) {
        update.status = body.status;
        events.push({
          action: body.status === "inactive" ? "admin.deactivated" : "admin.reactivated",
          description: `${auth.admin.name} ${body.status === "inactive" ? "deactivated" : "reactivated"} ${target.name}`,
        });
      }
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ ok: true, unchanged: true });
    }

    const updated = await Admin.findByIdAndUpdate(
      id,
      { $set: update },
      { returnDocument: "after", runValidators: true }
    ).lean();

    if (update.status === "inactive") {
      await revokeAllAdminSessions(target._id);
    }

    for (const ev of events) {
      await logActivity({
        actorAdminId: auth.admin.id,
        actorName: auth.admin.name,
        action: ev.action,
        entityType: "admin",
        entityId: String(updated._id),
        description: ev.description,
      });
    }

    return NextResponse.json({
      admin: {
        id: String(updated._id),
        name: updated.name,
        email: updated.email,
        role: updated.role,
        status: updated.status,
      },
    });
  } catch (err) {
    console.error("Admin PATCH error:", err.message);
    return NextResponse.json(
      { error: "Unable to update administrator account." },
      { status: 500 }
    );
  }
}
