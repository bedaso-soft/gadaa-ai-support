import { NextResponse } from "next/server";
import {
  OAUTH_STATE_COOKIE_NAME,
  getAppBaseUrl,
  getGoogleOAuthConfig,
} from "@/lib/auth.js";
import { generateSecureToken } from "@/lib/crypto.js";

export async function GET(request) {
  const { configured, clientId } = getGoogleOAuthConfig();
  const baseUrl = getAppBaseUrl(request);

  if (!configured) {
    return NextResponse.redirect(
      `${baseUrl}/login?error=google_not_configured`
    );
  }

  const state = await generateSecureToken(24);
  const redirectUri = `${baseUrl}/api/auth/google/callback`;

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });

  const response = NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );

  response.cookies.set(OAUTH_STATE_COOKIE_NAME, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });

  return response;
}
