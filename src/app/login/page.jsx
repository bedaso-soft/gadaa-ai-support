import { Suspense } from "react";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Bot, Send, ShieldCheck, TrendingUp } from "lucide-react";
import LoginForm from "@/components/LoginForm.jsx";
import { getCurrentSession, getGoogleOAuthConfig } from "@/lib/auth.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sign In — Gadaa AI Support",
};

const HIGHLIGHTS = [
  {
    icon: Bot,
    title: "AI-Powered Assistant",
    description: "Natural and helpful responses",
  },
  {
    icon: TrendingUp,
    title: "Lead Management",
    description: "Turn inquiries into customers",
  },
  {
    icon: ShieldCheck,
    title: "Secure & Reliable",
    description: "Your data is always safe",
  },
];

function DotGrid({ className = "", color = "rgba(148,163,184,0.35)" }) {
  return (
    <svg
      width="84"
      height="68"
      viewBox="0 0 84 68"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {Array.from({ length: 4 }).map((_, r) =>
        Array.from({ length: 5 }).map((__, c) => (
          <circle
            key={`${r}-${c}`}
            cx={6 + c * 18}
            cy={6 + r * 18}
            r="2.6"
            fill={color}
          />
        ))
      )}
    </svg>
  );
}

export default async function LoginPage() {
  const auth = await getCurrentSession();
  if (auth) {
    redirect("/dashboard");
  }

  const { configured: googleConfigured } = getGoogleOAuthConfig();

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F5F8FD] md:grid md:grid-cols-[52fr_48fr] lg:grid-cols-[53fr_47fr]">
      {/* =================================================== */}
      {/* LEFT DEEP NAVY BRANDING PANEL (Tablet + Desktop)    */}
      {/* =================================================== */}
      <aside className="relative hidden overflow-hidden bg-[#0B1F46] text-white md:flex md:flex-col md:justify-between md:px-8 md:py-7 lg:px-12 lg:py-9 xl:px-14">
        {/* Ambient blue lighting & depth gradients */}
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_52%,rgba(23,105,245,0.38)_0%,rgba(18,54,107,0.42)_38%,rgba(11,31,70,0.96)_78%)]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[#1769F5]/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-20 left-1/4 h-72 w-80 rounded-full bg-[#3B82F6]/25 blur-3xl"
          aria-hidden="true"
        />

        {/* Subtle decorative dot matrices */}
        <DotGrid
          className="absolute left-5 top-5 opacity-25"
          color="#93C5FD"
        />

        {/* Subtle city skyline silhouette behind bottom glow */}
        <svg
          viewBox="0 0 600 90"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute bottom-12 left-0 right-0 h-20 w-full opacity-25"
        >
          <path
            d="M0 90V68H24V58H42V72H60V46H78V46H82V70H104V52H128V74H146V42H164V36H180V66H202V54H224V30H242V30H246V62H268V48H288V72H312V38H332V38H336V64H360V50H384V68H408V44H428V66H460V90Z"
            fill="#020817"
          />
        </svg>

        {/* Bottom glowing blue wave streak */}
        <div
          className="pointer-events-none absolute bottom-12 left-0 right-0 h-[3px] bg-gradient-to-r from-[#1769F5]/20 via-[#3B82F6] to-[#38BDF8]"
          aria-hidden="true"
        />

        {/* Curved electric-blue & light-page S-wave divider on right edge */}
        <svg
          viewBox="0 0 120 800"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -right-px z-20 h-full w-16 lg:w-24 xl:w-28"
        >
          {/* Outer glowing electric blue ribbon */}
          <path
            d="M62 0C16 140 8 300 44 450C76 584 44 700 4 800H120V0H62Z"
            fill="#1769F5"
          />
          <path
            d="M78 0C36 145 30 300 66 450C98 584 68 700 30 800H120V0H78Z"
            fill="#3B82F6"
            opacity="0.55"
          />
          {/* Right panel cut matching #F5F8FD */}
          <path
            d="M90 0C50 148 44 302 80 452C112 586 86 704 52 800H120V0H90Z"
            fill="#F5F8FD"
          />
        </svg>

        {/* Top Branding Row */}
        <header className="relative z-10 flex items-center justify-between gap-4 pr-10 lg:pr-16">
          <div className="flex items-center gap-3">
            <Image
              src="/gadaa-g-logo.svg"
              alt="Gadaa Digital Solutions logo"
              width={44}
              height={44}
              priority
              unoptimized
              className="h-10 w-10 shrink-0 object-contain lg:h-11 lg:w-11"
            />
            <span className="h-8 w-px bg-white/30" aria-hidden="true" />
            <div className="leading-tight">
              <div className="text-[17px] font-bold tracking-tight text-white lg:text-[18px]">
                Gadaa
              </div>
              <div className="text-[12px] font-medium text-blue-100/90 lg:text-[13px]">
                Digital Solutions
              </div>
            </div>
          </div>

          <p className="hidden text-right text-[12px] font-medium italic leading-snug text-blue-100/80 xl:block">
            Innovative Solutions.
            <br />
            Greater Impact.
          </p>
        </header>

        {/* Center Hero Copy + Highlights + Mascot */}
        <div className="relative z-10 my-auto py-6 pr-8 lg:pr-14">
          <h1 className="text-[32px] font-bold leading-[1.08] tracking-tight lg:text-[42px] xl:text-[46px]">
            <span className="text-white">Gadaa </span>
            <span className="bg-gradient-to-r from-[#60A5FA] to-[#3B82F6] bg-clip-text text-transparent">
              AI Support
            </span>
          </h1>

          <p className="mt-3 max-w-md text-[17px] font-semibold leading-snug text-white lg:text-[20px]">
            Smart Customer Support
            <br />
            for a Smarter Business
          </p>

          <p className="mt-2.5 max-w-[300px] text-[13px] leading-relaxed text-blue-100/85 lg:text-[14px]">
            Get instant help, manage leads, and grow your business with the power of AI.
          </p>

          <div className="mt-6 grid grid-cols-1 items-end gap-5 lg:grid-cols-[245px_1fr] xl:grid-cols-[265px_1fr]">
            {/* Feature Highlights */}
            <ul className="space-y-3.5 pb-1">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.title} className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#12366B]/85 text-[#93C5FD] shadow-[0_6px_16px_rgba(2,8,23,0.35)]">
                      <Icon className="h-[19px] w-[19px]" />
                    </span>
                    <div className="min-w-0 leading-tight">
                      <div className="text-[13.5px] font-semibold text-white">
                        {item.title}
                      </div>
                      <div className="mt-0.5 text-[11.5px] text-blue-100/75">
                        {item.description}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* 3D AI Robot Mascot Illustration */}
            <div className="relative flex items-end justify-center lg:justify-end">
              <div
                className="pointer-events-none absolute inset-x-4 bottom-2 h-16 rounded-full bg-[#3B82F6]/35 blur-2xl"
                aria-hidden="true"
              />
              <Image
                src="/gadaa-ai-robot.jpg"
                alt="Gadaa AI Support friendly robot assistant giving a thumbs-up"
                width={380}
                height={380}
                priority
                className="relative z-10 h-auto w-full max-w-[260px] object-contain lg:max-w-[320px] xl:max-w-[370px]"
                style={{
                  maskImage:
                    "radial-gradient(ellipse 84% 82% at 50% 52%, #000 60%, transparent 100%)",
                  WebkitMaskImage:
                    "radial-gradient(ellipse 84% 82% at 50% 52%, #000 60%, transparent 100%)",
                }}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="relative z-10 flex items-center gap-2.5 pr-12 text-[12px] text-blue-100/85">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1769F5] text-white shadow-md">
            <Send className="h-3.5 w-3.5 -translate-x-[1px] translate-y-[0.5px]" />
          </span>
          <span className="truncate">
            Powered by <strong className="font-semibold text-white">Telegram</strong> • Built by{" "}
            <strong className="font-semibold text-white">Gadaa Digital Solutions</strong>
          </span>
        </footer>
      </aside>

      {/* =================================================== */}
      {/* RIGHT LIGHT LOGIN PANEL                             */}
      {/* =================================================== */}
      <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#F5F8FD]">
        {/* Subtle decorative sheen & dot grid matching mockup */}
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_12%,rgba(59,130,246,0.12)_0%,transparent_42%),radial-gradient(circle_at_15%_92%,rgba(23,105,245,0.08)_0%,transparent_40%)]"
          aria-hidden="true"
        />
        <DotGrid
          className="absolute right-4 top-4 hidden opacity-70 sm:block"
          color="#BFD4F6"
        />
        <DotGrid
          className="absolute bottom-5 left-3 hidden opacity-55 md:block"
          color="#BFD4F6"
        />

        {/* Compact Mobile Branding Header */}
        <header className="relative overflow-hidden bg-[#0B1F46] px-5 py-5 text-white md:hidden">
          <div
            className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#1769F5]/30 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative z-10 flex items-center gap-3">
            <Image
              src="/gadaa-g-logo.svg"
              alt="Gadaa Digital Solutions logo"
              width={40}
              height={40}
              priority
              unoptimized
              className="h-10 w-10 shrink-0 object-contain"
            />
            <span className="h-7 w-px bg-white/30" aria-hidden="true" />
            <div className="leading-tight">
              <div className="text-[16px] font-bold tracking-tight">
                Gadaa <span className="text-[#60A5FA]">AI Support</span>
              </div>
              <div className="text-[11.5px] text-blue-100/85">
                Gadaa Digital Solutions
              </div>
            </div>
          </div>
        </header>

        {/* Centered Login Card */}
        <main className="relative z-10 flex flex-1 items-center justify-center px-5 py-8 sm:px-8 md:py-10">
          <div className="w-full max-w-[436px] rounded-[24px] border border-[#DCE5F0] bg-[#FFFFFF] p-6 shadow-[0_20px_50px_rgba(11,31,70,0.08)] sm:p-9">
            <Suspense
              fallback={
                <div className="space-y-4 py-4">
                  <div className="gadaa-skeleton mx-auto h-14 w-14 rounded-2xl" />
                  <div className="gadaa-skeleton mx-auto h-8 w-44 rounded" />
                  <div className="gadaa-skeleton mx-auto h-4 w-64 rounded" />
                  <div className="gadaa-skeleton h-11 w-full rounded-[10px]" />
                  <div className="gadaa-skeleton h-11 w-full rounded-[10px]" />
                </div>
              }
            >
              <LoginForm googleConfigured={googleConfigured} />
            </Suspense>
          </div>
        </main>

        {/* Mobile footer attribution */}
        <footer className="relative z-10 px-5 pb-5 text-center text-[11.5px] text-[#64748B] md:hidden">
          Powered by Telegram • Built by Gadaa Digital Solutions
        </footer>
      </div>
    </div>
  );
}
