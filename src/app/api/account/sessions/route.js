import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Session from "@/models/Session.js";
import { requireApiAuth, revokeAllAdminSessions } from "@/lib/auth.js";
import { isValidObjectId } from "@/lib/validation.js";

export async function GET() {
  const { auth, error } = await requireApiAuth("account.manage");
  if (error) return error;

  try {
    await connectDB();
    const sessions = await Session.find({
      adminId: auth.admin.id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    })
      .sort({ lastActiveAt: -1 })
      .select("loginMethod userAgent ipAddress rememberMe createdAt lastActiveAt expiresAt")
      .lean();

    return NextResponse.json({
      sessions: sessions.map((s) => ({
        id: String(s._id),
        isCurrent: String(s._id) === auth.session.id,
        loginMethod: s.loginMethod,
        userAgent: s.userAgent || "Unknown device",
        ipAddress: s.ipAddress || "Unknown IP",
        rememberMe: Boolean(s.rememberMe),
        createdAt: s.createdAt,
        lastActiveAt: s.lastActiveAt,
        expiresAt: s.expiresAt,
      })),
    });
  } catch (err) {
    console.error("Sessions GET error:", err.message);
    return NextResponse.json(
      { error: "Unable to load active sessions." },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  const { auth, error } = await requireApiAuth("account.manage");
  if (error) return error;

  const url = new URL(request.url);
  const mode = url.searchParams.get("mode");
  const sessionId = url.searchParams.get("id");

  try {
    await connectDB();

    if (mode === "others") {
      const revoked = await revokeAllAdminSessions(auth.admin.id, auth.session.id);
      return NextResponse.json({ ok: true, revoked });
    }

    if (!isValidObjectId(sessionId)) {
      return NextResponse.json({ error: "Invalid session ID." }, { status: 400 });
    }

    if (sessionId === auth.session.id) {
      return NextResponse.json(
        { error: "Use Logout to end your current session." },
        { status: 400 }
      );
    }

    const updated = await Session.updateOne(
      { _id: sessionId, adminId: auth.admin.id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    if (!updated.modifiedCount) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, revoked: 1 });
  } catch (err) {
    console.error("Sessions DELETE error:", err.message);
    return NextResponse.json(
      { error: "Unable to revoke session." },
      { status: 500 }
    );
  }
}
