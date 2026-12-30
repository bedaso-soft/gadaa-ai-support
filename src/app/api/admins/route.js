import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Admin from "@/models/Admin.js";
import { requireApiAuth } from "@/lib/auth.js";
import { isEmailConfigured } from "@/lib/email.js";

export async function GET() {
  const { error } = await requireApiAuth("admins.manage");
  if (error) return error;

  try {
    await connectDB();
    const admins = await Admin.find()
      .sort({ createdAt: 1 })
      .select("name email role status authProviders lastLoginAt lastLoginMethod invitedAt activatedAt createdAt")
      .lean();

    return NextResponse.json({
      admins: admins.map((a) => ({
        id: String(a._id),
        name: a.name,
        email: a.email,
        role: a.role,
        status: a.status,
        authProviders: a.authProviders || [],
        lastLoginAt: a.lastLoginAt || null,
        lastLoginMethod: a.lastLoginMethod || null,
        invitedAt: a.invitedAt || null,
        activatedAt: a.activatedAt || null,
        createdAt: a.createdAt,
      })),
      emailConfigured: isEmailConfigured(),
    });
  } catch (err) {
    console.error("Admins GET error:", err.message);
    return NextResponse.json(
      { error: "Unable to load administrator accounts." },
      { status: 500 }
    );
  }
}
