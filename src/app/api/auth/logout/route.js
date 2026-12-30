import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  clearSessionCookieOptions,
  getCurrentSession,
  revokeCurrentSession,
} from "@/lib/auth.js";
import { logActivity } from "@/lib/activity.js";

export async function POST() {
  const auth = await getCurrentSession();

  await revokeCurrentSession();

  if (auth?.admin) {
    await logActivity({
      actorAdminId: auth.admin.id,
      actorName: auth.admin.name,
      action: "admin.logout",
      entityType: "admin",
      entityId: auth.admin.id,
      description: `${auth.admin.name} signed out`,
    });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", clearSessionCookieOptions());
  return response;
}
