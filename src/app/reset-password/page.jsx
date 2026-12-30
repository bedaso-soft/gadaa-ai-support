"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, Lock } from "lucide-react";
import BrandLogo from "@/components/BrandLogo.jsx";
import { AlertBanner } from "@/components/UIStates.jsx";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!token) {
      setError("Missing password reset token.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to reset password.");
        return;
      }
      setSuccess(data.message || "Password updated successfully.");
      setPassword("");
      setConfirm("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <h1 className="text-[24px] font-bold tracking-tight text-ink">
        Set a new password
      </h1>
      <p className="mt-1.5 text-[14px] text-ink-secondary">
        Choose a strong password with at least 10 characters, including letters and numbers.
      </p>

      {error && (
        <AlertBanner variant="error" className="mt-5">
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
          <label className="mb-1.5 block text-[12px] font-medium text-ink">
            New password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 10 characters"
              className="gadaa-input h-11 w-full pl-10 pr-3.5 text-[14px]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] font-medium text-ink">
            Confirm new password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter password"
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
              Updating...
            </>
          ) : (
            "Update password"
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
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-page flex flex-col">
      <header className="bg-[#0B1F46] px-5 py-4">
        <div className="mx-auto max-w-5xl">
          <BrandLogo variant="dark" />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="gadaa-card w-full max-w-[440px] p-6 sm:p-8">
          <Suspense fallback={<div className="gadaa-skeleton h-48 w-full rounded-xl" />}>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
