"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from "lucide-react";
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
    <div className="w-full">
      {/* Top G-monogram & Heading */}
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3.5 flex h-14 w-14 items-center justify-center">
          <Image
            src="/gadaa-g-logo.svg"
            alt="Gadaa Digital Solutions"
            width={56}
            height={56}
            priority
            unoptimized
            className="h-14 w-14 object-contain"
          />
        </div>
        <h1 className="text-[28px] sm:text-[30px] font-bold tracking-tight text-[#0B1F46] leading-tight">
          Welcome Back!
        </h1>
        <p className="mt-1.5 text-[14px] text-[#64748B]">
          Sign in to your Gadaa AI Support dashboard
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
            className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold text-[#17243B]"
          >
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#1769F5]/12 text-[#1769F5]">
              <Mail className="h-3.5 w-3.5" />
            </span>
            Email Address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            className="h-11 w-full rounded-[10px] border border-[#DCE5F0] bg-[#FFFFFF] px-3.5 text-[14px] text-[#17243B] placeholder-[#94A3B8] transition-all focus:border-[#1769F5] focus:outline-none focus:ring-3 focus:ring-[#1769F5]/15"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="password"
              className="flex items-center gap-2 text-[13px] font-semibold text-[#17243B]"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#1769F5]/12 text-[#1769F5]">
                <Lock className="h-3.5 w-3.5" />
              </span>
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-[12.5px] font-medium text-[#1769F5] transition-colors hover:text-[#3B82F6]"
            >
              Forgot Password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-11 w-full rounded-[10px] border border-[#DCE5F0] bg-[#FFFFFF] pl-3.5 pr-11 text-[14px] text-[#17243B] placeholder-[#94A3B8] transition-all focus:border-[#1769F5] focus:outline-none focus:ring-3 focus:ring-[#1769F5]/15"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#64748B] transition-colors hover:bg-[#F5F8FD] hover:text-[#17243B]"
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

        <label className="flex cursor-pointer select-none items-center gap-2.5 pt-0.5 text-[13px] text-[#17243B]">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-[#DCE5F0] accent-[#1769F5]"
          />
          Remember me for 30 days
        </label>

        <button
          type="submit"
          disabled={loading}
          className="mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-gradient-to-r from-[#1769F5] to-[#1D78FF] text-[14.5px] font-semibold text-white shadow-[0_6px_16px_rgba(23,105,245,0.28)] transition-all hover:from-[#155FE0] hover:to-[#3B82F6] hover:shadow-[0_8px_20px_rgba(23,105,245,0.34)] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" />
              Sign In
            </>
          )}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#DCE5F0]" />
        <span className="text-[12px] font-medium text-[#64748B]">or</span>
        <div className="h-px flex-1 bg-[#DCE5F0]" />
      </div>

      <a
        href="/api/auth/google"
        className={`flex h-11 w-full items-center justify-center gap-2.5 rounded-[10px] border border-[#DCE5F0] bg-[#FFFFFF] text-[14px] font-semibold text-[#17243B] shadow-[0_1px_2px_rgba(11,31,70,0.04)] transition-colors hover:border-[#CBD5E1] hover:bg-[#F5F8FD] ${
          !googleConfigured ? "opacity-85" : ""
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

      <div className="mt-5 flex items-start justify-center gap-2 text-center text-[12px] leading-snug text-[#64748B]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1769F5]" />
        <span>
          Access is restricted to authorized Gadaa Digital Solutions administrators.
        </span>
      </div>
    </div>
  );
}
