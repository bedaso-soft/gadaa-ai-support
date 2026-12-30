import { NextResponse } from "next/server";
import { getCurrentSession, getGoogleOAuthConfig } from "@/lib/auth.js";

export async function GET() {
  const auth = await getCurrentSession();
  const google = getGoogleOAuthConfig();

  if (!auth) {
    return NextResponse.json(
      { authenticated: false, googleConfigured: google.configured },
      { status: 401 }
    );
  }

  return NextResponse.json({
    authenticated: true,
    admin: auth.admin,
    session: auth.session,
    googleConfigured: google.configured,
  });
}
