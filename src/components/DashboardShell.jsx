"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";
import { RoleBadge } from "./Badges.jsx";
import { formatRoleLabel, getInitials } from "@/lib/format.js";

const MAIN_NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/leads", label: "Leads", icon: Users },
  { href: "/dashboard/conversations", label: "Conversations", icon: MessageSquare },
  { href: "/dashboard/system-status", label: "System Status", icon: Activity, roles: ["owner", "admin"] },
];

const ADMIN_NAV = [
  { href: "/dashboard/admins", label: "Admin Management", icon: ShieldCheck, roles: ["owner"] },
  { href: "/dashboard/settings", label: "Settings", icon: Settings, roles: ["owner", "admin"] },
];

function buildBreadcrumbs(pathname) {
  const parts = pathname.split("/").filter(Boolean);
  const crumbs = [{ label: "Dashboard", href: "/dashboard" }];

  if (parts.length <= 1) return crumbs;

  const sectionMap = {
    leads: "Leads",
    conversations: "Conversations",
    "system-status": "System Status",
    admins: "Admin Management",
    settings: "Settings",
    account: "My Account",
  };

  const section = parts[1];
  if (section) {
    crumbs.push({
      label: sectionMap[section] || section,
      href: `/dashboard/${section}`,
    });
  }

  if (parts[2]) {
    let detailLabel = "Details";
    if (section === "conversations") {
      try {
        detailLabel = decodeURIComponent(parts[2]);
      } catch {
        detailLabel = parts[2];
      }
    }
    crumbs.push({
      label: detailLabel,
      href: pathname,
    });
  }

  return crumbs;
}

export default function DashboardShell({ admin, appearance = "light", children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    const html = document.documentElement;
    if (appearance === "dark") {
      html.setAttribute("data-theme", "dark");
    } else if (appearance === "system") {
      const dark = window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
      html.setAttribute("data-theme", dark ? "dark" : "light");
    } else {
      html.setAttribute("data-theme", "light");
    }
  }, [appearance]);

  useEffect(() => {
    function handleOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const isActive = (item) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const visibleMain = MAIN_NAV.filter(
    (item) => !item.roles || item.roles.includes(admin?.role)
  );
  const visibleAdmin = ADMIN_NAV.filter(
    (item) => !item.roles || item.roles.includes(admin?.role)
  );
  const breadcrumbs = buildBreadcrumbs(pathname);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[#0B1F46] text-white">
      {/* Sidebar header */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="min-w-0">
          <BrandLogo variant="dark" collapsed={!isMobile && collapsed} />
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
        <div>
          {(!collapsed || isMobile) && (
            <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Workspace
            </p>
          )}
          <div className="space-y-1">
            {visibleMain.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  title={!isMobile && collapsed ? item.label : undefined}
                  className={`flex items-center gap-3 rounded-[9px] px-3 py-2.5 text-[14px] font-medium transition-colors ${
                    active
                      ? "bg-[#1769F5] text-white shadow-sm"
                      : "text-slate-200/85 hover:bg-white/10 hover:text-white"
                  } ${!isMobile && collapsed ? "justify-center px-2" : ""}`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        </div>

        {visibleAdmin.length > 0 && (
          <div>
            {(!collapsed || isMobile) && (
              <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Administration
              </p>
            )}
            <div className="space-y-1">
              {visibleAdmin.map((item) => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    title={!isMobile && collapsed ? item.label : undefined}
                    className={`flex items-center gap-3 rounded-[9px] px-3 py-2.5 text-[14px] font-medium transition-colors ${
                      active
                        ? "bg-[#1769F5] text-white shadow-sm"
                        : "text-slate-200/85 hover:bg-white/10 hover:text-white"
                    } ${!isMobile && collapsed ? "justify-center px-2" : ""}`}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Bottom section */}
      <div className="border-t border-white/10 px-3 py-3 space-y-1">
        <Link
          href="/dashboard/account"
          onClick={() => setMobileOpen(false)}
          title={!isMobile && collapsed ? "My Account" : undefined}
          className={`flex items-center gap-3 rounded-[9px] px-3 py-2.5 text-[14px] font-medium transition-colors ${
            pathname === "/dashboard/account"
              ? "bg-[#1769F5] text-white"
              : "text-slate-200/85 hover:bg-white/10 hover:text-white"
          } ${!isMobile && collapsed ? "justify-center px-2" : ""}`}
        >
          <UserCircle className="h-[18px] w-[18px] shrink-0" />
          {(!collapsed || isMobile) && <span>My Account</span>}
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          title={!isMobile && collapsed ? "Logout" : undefined}
          className={`flex w-full items-center gap-3 rounded-[9px] px-3 py-2.5 text-[14px] font-medium text-slate-200/85 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-60 ${
            !isMobile && collapsed ? "justify-center px-2" : ""
          }`}
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" />
          {(!collapsed || isMobile) && <span>{loggingOut ? "Signing out..." : "Logout"}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-page flex">
      {/* Desktop / Tablet Sidebar */}
      <aside
        className={`hidden md:flex md:flex-col md:fixed md:inset-y-0 md:left-0 z-30 transition-all duration-200 ${
          collapsed ? "md:w-[74px]" : "md:w-[252px]"
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-[#0B1F46]/55 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-[264px] max-w-[85vw] shadow-2xl">
            {sidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main layout column */}
      <div
        className={`flex min-h-screen flex-1 flex-col min-w-0 transition-all duration-200 ${
          collapsed ? "md:pl-[74px]" : "md:pl-[252px]"
        }`}
      >
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-card px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-ink-secondary hover:bg-subtle hover:text-ink md:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="hidden rounded-lg p-2 text-ink-secondary hover:bg-subtle hover:text-ink md:inline-flex"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-[18px] w-[18px]" />
              ) : (
                <PanelLeftClose className="h-[18px] w-[18px]" />
              )}
            </button>

            {/* Breadcrumbs */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] min-w-0 overflow-hidden">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <div key={crumb.href} className="flex items-center gap-1.5 min-w-0">
                    {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />}
                    {isLast ? (
                      <span className="truncate font-medium text-ink">{crumb.label}</span>
                    ) : (
                      <Link
                        href={crumb.href}
                        className="truncate text-ink-secondary hover:text-brand hidden sm:inline"
                      >
                        {crumb.label}
                      </Link>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Profile dropdown */}
          <div className="relative shrink-0" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((o) => !o)}
              className="flex items-center gap-2.5 rounded-xl border border-transparent px-2 py-1.5 transition-colors hover:border-line hover:bg-subtle"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#12366B] text-[12px] font-semibold text-white">
                {getInitials(admin?.name)}
              </div>
              <div className="hidden text-left sm:block leading-tight">
                <div className="max-w-[140px] truncate text-[13px] font-semibold text-ink">
                  {admin?.name || "Administrator"}
                </div>
                <div className="text-[11px] text-ink-secondary">
                  {formatRoleLabel(admin?.role)}
                </div>
              </div>
              <ChevronDown className="h-4 w-4 text-ink-muted hidden sm:block" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-xl border border-line bg-card p-1.5 shadow-lg z-40">
                <div className="border-b border-line px-3 py-2.5 mb-1">
                  <div className="truncate text-[13px] font-semibold text-ink">
                    {admin?.name}
                  </div>
                  <div className="truncate text-[12px] text-ink-secondary mb-1.5">
                    {admin?.email}
                  </div>
                  <RoleBadge role={admin?.role} />
                </div>
                <Link
                  href="/dashboard/account"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-ink hover:bg-subtle"
                >
                  <UserCircle className="h-4 w-4 text-ink-secondary" />
                  My Account
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-[#DC2626] hover:bg-[#DC2626]/8 disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" />
                  {loggingOut ? "Signing out..." : "Logout"}
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
