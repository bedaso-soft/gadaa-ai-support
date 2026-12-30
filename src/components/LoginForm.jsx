"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { AlertBanner } from "./UIStates.jsx";

const OAUTH_ERRORS = {
  google_not_configured:
    "Google sign-in is not configured on this server yet. Please sign in with your email and password.",
  google_cancelled: "Google sign-in was cancelled.",
  google_state_invalid: "Security verification failed for Google sign-in. Please try again.",
  google_exchange_failed: "Unable to complete Google sign-in. Please try again.",
  google_profile_failed: "Unable to retrieve your Google profile. Please try again.",
  google_email_unverified: "Your Google account email must be verified to sign in.",
  google_unauthorized:
    "This Google account is not authorized to access the Gadaa AI Support dashboard.",
  account_inactive: "This administrator account has been deactivated.",
  account_invited: "Please accept your administrator invitation before signing in.",
  google_account_mismatch:
    "This email is linked to a different Google account. Please contact the Owner.",
  google_error: "An unexpected error occurred during Google sign-in.",
};

export default function LoginForm({ googleConfigured = false }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oauthErrorCode = searchParams.get("error");
  const initialError = oauthErrorCode ? OAUTH_ERRORS[oauthErrorCode] || "Sign-in failed." : "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[420px]">
      <div className="mb-7">
        <h1 className="text-[28px] font-bold tracking-tight text-ink">
          Welcome back
        </h1>
        <p className="mt-1.5 text-[14px] text-ink-secondary">
          Sign in to your Gadaa AI Support dashboard.
        </p>
      </div>

      {error && (
        <AlertBanner variant="error" className="mb-5">
          {error}
        </AlertBanner>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-[12px] font-medium text-ink"
          >
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@gadaadigital.com"
              className="gadaa-input h-11 w-full pl-10 pr-3.5 text-[14px]"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-[12px] font-medium text-ink"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-[12px] font-medium text-[#1769F5] hover:text-[#3B82F6]"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="gadaa-input h-11 w-full pl-10 pr-10 text-[14px]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-muted hover:text-ink"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <label className="flex items-center gap-2 text-[13px] text-ink-secondary cursor-pointer select-none">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-line accent-[#1769F5]"
          />
          Remember me for 30 days
        </label>

        <button
          type="submit"
          disabled={loading}
          className="gadaa-btn-primary flex h-11 w-full items-center justify-center gap-2 text-[14px] font-semibold"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            "Sign In"
          )}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-line" />
        <span className="text-[12px] font-medium text-ink-muted">or</span>
        <div className="h-px flex-1 bg-line" />
      </div>

      <a
        href="/api/auth/google"
        className={`gadaa-btn-secondary flex h-11 w-full items-center justify-center gap-2.5 text-[14px] font-medium ${
          !googleConfigured ? "opacity-80" : ""
        }`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        Continue with Google
      </a>

      <p className="mt-6 text-center text-[12px] text-ink-muted">
        Access is restricted to authorized Gadaa Digital Solutions administrators.
      </p>
    </div>
  );
}
