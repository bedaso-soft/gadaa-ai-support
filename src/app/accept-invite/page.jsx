"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import BrandLogo from "@/components/BrandLogo.jsx";
import { AlertBanner } from "@/components/UIStates.jsx";

function AcceptInviteForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Invitation token is missing.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/accept-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to activate account.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <h1 className="text-[24px] font-bold tracking-tight text-ink">
        Activate your account
      </h1>
      <p className="mt-1.5 text-[14px] text-ink-secondary">
        Create a password to complete your Gadaa AI Support administrator invitation.
      </p>

      {error && (
        <AlertBanner variant="error" className="mt-5">
          {error}
        </AlertBanner>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-[12px] font-medium text-ink">
            Password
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
            Confirm password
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
              Activating...
            </>
          ) : (
            "Activate account"
          )}
        </button>
      </form>

      <div className="mt-6 text-center">
        <Link
          href="/login"
          className="text-[13px] font-medium text-[#1769F5] hover:text-[#3B82F6]"
        >
          Go to sign in
        </Link>
      </div>
    </>
  );
}

export default function AcceptInvitePage() {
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
            <AcceptInviteForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
