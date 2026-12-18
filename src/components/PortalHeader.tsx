"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CloudRain,
  Globe,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  QrCode,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export interface HeaderUser {
  id: string;
  name: string;
  nameHi: string | null;
  email: string;
  role: "TRAINEE" | "TRAINER" | "ADMIN";
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  department: string;
  cadre: string;
}

function dashboardPathFor(user: HeaderUser): string {
  if (user.approvalStatus !== "APPROVED") return "/pending-approval";
  if (user.role === "ADMIN") return "/admin";
  if (user.role === "TRAINER") return "/trainer";
  return "/trainee";
}

export function PortalHeader({ user }: { user: HeaderUser | null }) {
  const { locale, toggleLocale, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
      setMobileOpen(false);
    }
  };

  const displayName = user
    ? locale === "hi" && user.nameHi
      ? user.nameHi
      : user.name
    : null;

  const workspaceHref = user ? dashboardPathFor(user) : "/login";

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      <div className="tricolor-strip" />

      {/* Top Official Government Strip */}
      <div className="bg-[#0c2d57] text-slate-100 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium tracking-wide">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">{t.ministryHeader}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded bg-white/10 text-amber-200 font-medium">
              {t.problemStatementBadge}
            </span>
            <button
              type="button"
              onClick={toggleLocale}
              data-testid="language-toggle"
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-white text-[#0c2d57] font-semibold hover:bg-amber-50 transition cursor-pointer"
              aria-label="Toggle language between English and Hindi"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{t.langToggleLabel}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#0c2d57] text-white flex items-center justify-center shadow-sm shrink-0">
              <CloudRain className="w-6 h-6 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-[#0c2d57] text-base sm:text-lg leading-tight truncate">
                {t.portalName}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-600 truncate">
                {t.portalSubtitle}
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-2">
            <Link
              href="/"
              className={`px-3 py-2 rounded-md text-sm font-medium transition ${
                pathname === "/"
                  ? "bg-blue-50 text-[#0c2d57]"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {t.navHome}
            </Link>

            <Link
              href="/verify"
              className={`inline-flex items-center gap-1 px-3 py-2 rounded-md text-sm font-medium transition ${
                pathname.startsWith("/verify")
                  ? "bg-blue-50 text-[#0c2d57]"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <QrCode className="w-4 h-4 text-[#15803d]" />
              <span>{locale === "hi" ? "सत्यापन" : "Verify Cert"}</span>
            </Link>

            {user ? (
              <>
                <Link
                  href={workspaceHref}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition ${
                    pathname.startsWith("/trainee") ||
                    pathname.startsWith("/trainer") ||
                    pathname.startsWith("/admin") ||
                    pathname.startsWith("/pending-approval")
                      ? "bg-[#0c2d57] text-white"
                      : "bg-blue-50 text-[#0c2d57] hover:bg-blue-100"
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>{t.navDashboard}</span>
                </Link>

                <div className="pl-2 ml-1 border-l border-slate-200 flex items-center gap-2">
                  <div className="text-right leading-tight">
                    <div className="text-xs font-semibold text-slate-900">
                      {displayName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {user.role} •{" "}
                      <span
                        className={
                          user.approvalStatus === "APPROVED"
                            ? "text-emerald-700 font-semibold"
                            : user.approvalStatus === "PENDING"
                            ? "text-amber-700 font-semibold"
                            : "text-red-700 font-semibold"
                        }
                      >
                        {user.approvalStatus}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t.navLogout}</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition ${
                    pathname.startsWith("/login")
                      ? "bg-[#0c2d57] text-white"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t.navLogin}</span>
                </Link>
                <Link
                  href="/signup"
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-sm font-semibold transition shadow-sm ${
                    pathname.startsWith("/signup")
                      ? "bg-[#c2410c] text-white ring-2 ring-[#ea580c]/30"
                      : "bg-[#ea580c] text-white hover:bg-[#c2410c]"
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t.navSignup}</span>
                </Link>
              </>
            )}
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-md text-slate-700 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-md text-sm font-medium text-slate-800 hover:bg-slate-100"
            >
              {t.navHome}
            </Link>
            <Link
              href="/verify"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-md text-sm font-medium text-slate-800 hover:bg-slate-100"
            >
              {locale === "hi" ? "प्रमाणपत्र सत्यापन" : "Verify Certificate"}
            </Link>
            {user ? (
              <>
                <Link
                  href={workspaceHref}
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2 rounded-md text-sm font-semibold bg-blue-50 text-[#0c2d57]"
                >
                  {t.navDashboard} ({displayName} — {user.role})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  {t.navLogout}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className={`block px-3 py-2 rounded-md text-sm font-medium ${
                    pathname.startsWith("/login")
                      ? "bg-[#0c2d57] text-white"
                      : "text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  {t.navLogin}
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className={`block px-3 py-2 rounded-md text-sm font-semibold text-white ${
                    pathname.startsWith("/signup")
                      ? "bg-[#c2410c]"
                      : "bg-[#ea580c]"
                  }`}
                >
                  {t.navSignup}
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
