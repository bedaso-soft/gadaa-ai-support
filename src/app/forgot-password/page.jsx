"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Mail } from "lucide-react";
import BrandLogo from "@/components/BrandLogo.jsx";
import { AlertBanner } from "@/components/UIStates.jsx";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to send recovery link.");
        return;
      }

      setSuccess(
        data.message ||
          "If an active administrator account matches that email, a password recovery link has been sent."
      );
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-page flex flex-col">
      <header className="bg-[#0B1F46] px-5 py-4">
        <div className="mx-auto max-w-5xl">
          <BrandLogo variant="dark" />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="gadaa-card w-full max-w-[440px] p-6 sm:p-8">
          <h1 className="text-[24px] font-bold tracking-tight text-ink">
            Reset your password
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-secondary">
            Enter your administrator email address and we&apos;ll send a recovery link when email delivery is configured.
          </p>

          {error && (
            <AlertBanner variant="warning" className="mt-5">
              {error}
            </AlertBanner>
          )}
          {success && (
            <AlertBanner variant="success" className="mt-5">
              {success}
            </AlertBanner>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="reset-email"
                className="mb-1.5 block text-[12px] font-medium text-ink"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@gadaadigital.com"
                  className="gadaa-input h-11 w-full pl-10 pr-3.5 text-[14px]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="gadaa-btn-primary flex h-11 w-full items-center justify-center gap-2 text-[14px] font-semibold"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending link...
                </>
              ) : (
                "Send recovery link"
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1769F5] hover:text-[#3B82F6]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to login
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
