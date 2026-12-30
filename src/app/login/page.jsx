import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ShieldCheck, MessageSquare, Activity } from "lucide-react";
import BrandLogo from "@/components/BrandLogo.jsx";
import LoginForm from "@/components/LoginForm.jsx";
import { getCurrentSession, getGoogleOAuthConfig } from "@/lib/auth.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sign In — Gadaa AI Support",
};

export default async function LoginPage() {
  const auth = await getCurrentSession();
  if (auth) {
    redirect("/dashboard");
  }

  const { configured: googleConfigured } = getGoogleOAuthConfig();

  return (
    <div className="min-h-screen bg-page lg:grid lg:grid-cols-[1.08fr_1fr]">
      {/* Left Deep Navy Branding Panel (Desktop) */}
      <aside className="hidden lg:flex flex-col justify-between bg-[#0B1F46] p-12 text-white relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#1769F5]/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-[#12366B]/60 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <BrandLogo variant="dark" />
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#12366B]/55 p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
                <span className="text-[12px] font-medium text-slate-200">
                  AI Support Workspace
                </span>
              </div>
              <span className="rounded-full bg-[#1769F5]/25 px-2.5 py-0.5 text-[11px] font-medium text-blue-200">
                Telegram Bot
              </span>
            </div>

            <div className="space-y-3 text-[13px]">
              <div className="max-w-[85%] rounded-xl rounded-tl-sm bg-white/10 px-3.5 py-2.5 text-slate-100">
                Hello! We need a modern website with room booking for our hotel.
              </div>
              <div className="ml-auto max-w-[88%] rounded-xl rounded-tr-sm bg-[#1769F5] px-3.5 py-2.5 text-white">
                Welcome to Gadaa Digital Solutions! I can help capture your project requirements for our Website Development team.
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-[28px] font-bold leading-tight tracking-tight">
              Manage customer support with clarity and confidence.
            </h2>
            <p className="text-[14px] leading-relaxed text-slate-300">
              Monitor Telegram AI conversations, qualify customer leads, and keep an eye on your support infrastructure from one clean workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 pt-2 text-[13px] text-slate-200">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                <MessageSquare className="h-4 w-4 text-[#3B82F6]" />
              </span>
              Full persistent conversation archives with 12-message AI context
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                <Activity className="h-4 w-4 text-[#3B82F6]" />
              </span>
              Live health checks for Telegram, Groq AI, and MongoDB
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                <ShieldCheck className="h-4 w-4 text-[#3B82F6]" />
              </span>
              Role-based access control for authorized administrators only
            </div>
          </div>
        </div>

        <p className="relative z-10 text-[12px] text-slate-400">
          © {new Date().getFullYear()} Gadaa Digital Solutions. All rights reserved.
        </p>
      </aside>

      {/* Right Login Panel */}
      <div className="flex min-h-screen flex-col">
        {/* Compact mobile header */}
        <header className="bg-[#0B1F46] px-5 py-4 lg:hidden">
          <BrandLogo variant="dark" />
        </header>

        <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="gadaa-card w-full max-w-[468px] p-6 sm:p-9">
            <Suspense
              fallback={
                <div className="space-y-4">
                  <div className="gadaa-skeleton h-8 w-44 rounded" />
                  <div className="gadaa-skeleton h-4 w-64 rounded" />
                  <div className="gadaa-skeleton h-11 w-full rounded-lg" />
                  <div className="gadaa-skeleton h-11 w-full rounded-lg" />
                </div>
              }
            >
              <LoginForm googleConfigured={googleConfigured} />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
