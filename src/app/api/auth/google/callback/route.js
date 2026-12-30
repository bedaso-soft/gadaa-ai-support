import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Admin from "@/models/Admin.js";
import {
  OAUTH_STATE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  createSession,
  getAppBaseUrl,
  getGoogleOAuthConfig,
  getSessionCookieOptions,
} from "@/lib/auth.js";
import { timingSafeEqualHex } from "@/lib/crypto.js";
import { logActivity } from "@/lib/activity.js";
import { normalizeEmail } from "@/lib/validation.js";

function redirectWithError(baseUrl, code) {
  const response = NextResponse.redirect(`${baseUrl}/login?error=${code}`);
  response.cookies.set(OAUTH_STATE_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function GET(request) {
  const baseUrl = getAppBaseUrl(request);
  const { configured, clientId, clientSecret } = getGoogleOAuthConfig();

  if (!configured) {
    return redirectWithError(baseUrl, "google_not_configured");
  }

  const url = new URL(request.url);
  const oauthError = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (oauthError || !code || !state) {
    return redirectWithError(baseUrl, "google_cancelled");
  }

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(OAUTH_STATE_COOKIE_NAME)?.value || "";

  if (!expectedState || !timingSafeEqualHex(state, expectedState)) {
    return redirectWithError(baseUrl, "google_state_invalid");
  }

  try {
    const redirectUri = `${baseUrl}/api/auth/google/callback`;

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!tokenRes.ok) {
      return redirectWithError(baseUrl, "google_exchange_failed");
    }

    const tokens = await tokenRes.json();
    if (!tokens.access_token) {
      return redirectWithError(baseUrl, "google_exchange_failed");
    }

    const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
      signal: AbortSignal.timeout(10000),
    });

    if (!userRes.ok) {
      return redirectWithError(baseUrl, "google_profile_failed");
    }

    const profile = await userRes.json();
    const email = normalizeEmail(profile?.email);

    // Strictly require verified Google email
    if (!email || profile?.email_verified !== true || !profile?.sub) {
      return redirectWithError(baseUrl, "google_email_unverified");
    }

    await connectDB();

    // Only permit pre-authorized administrators. NEVER auto-create accounts.
    const admin = await Admin.findOne({ email });
    if (!admin) {
      return redirectWithError(baseUrl, "google_unauthorized");
    }

    if (admin.status === "inactive") {
      return redirectWithError(baseUrl, "account_inactive");
    }

    if (admin.status === "invited") {
      return redirectWithError(baseUrl, "account_invited");
    }

    if (admin.googleSub && admin.googleSub !== profile.sub) {
      return redirectWithError(baseUrl, "google_account_mismatch");
    }

    const update = {
      googleSub: profile.sub,
      avatarUrl: profile.picture || admin.avatarUrl || null,
    };
    const providers = new Set(Array.isArray(admin.authProviders) ? admin.authProviders : []);
    providers.add("google");
    update.authProviders = Array.from(providers);

    await Admin.updateOne({ _id: admin._id }, { $set: update });

    const { token, expiresAt } = await createSession({
      adminId: admin._id,
      loginMethod: "google",
      rememberMe: true,
      request,
    });

    await logActivity({
      actorAdminId: admin._id,
      actorName: admin.name,
      action: "admin.login",
      entityType: "admin",
      entityId: String(admin._id),
      description: `${admin.name} signed in using Google`,
      metadata: { method: "google" },
    });

    const response = NextResponse.redirect(`${baseUrl}/dashboard`);
    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(expiresAt)
    );
    response.cookies.set(OAUTH_STATE_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    console.error("Google OAuth callback error:", error.message);
    return redirectWithError(baseUrl, "google_error");
  }
}
