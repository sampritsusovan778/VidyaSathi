"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, LogIn, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";

export default function LoginPage() {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      router.push(data.redirectTo || "/");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleDemoAutofill = (demoEmail: string, demoPassword: string, autoSubmit: boolean) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    if (autoSubmit) {
      void performLogin(demoEmail, demoPassword);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Real Login Form */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-2 text-[#0c2d57] mb-2">
            <KeyRound className="w-5 h-5 text-[#ea580c]" />
            <h1 className="text-2xl font-bold">{t.loginTitle}</h1>
          </div>
          <p className="text-sm text-slate-600 mb-6">{t.loginSubtitle}</p>

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5"
              >
                {t.emailLabel}
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@imd.gov.in"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0c2d57] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5"
              >
                {t.passwordLabel}
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0c2d57] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0c2d57] hover:bg-[#133e75] text-white font-semibold py-2.5 px-4 text-sm transition shadow-sm disabled:opacity-60 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? t.signingInButton : t.signInButton}</span>
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-sm text-slate-600 flex flex-wrap items-center justify-between gap-2">
            <span>{t.noAccountPrompt}</span>
            <Link
              href="/signup"
              className="font-semibold text-[#ea580c] hover:underline"
            >
              {t.signupLink} →
            </Link>
          </div>
        </div>

        {/* 1-Click Demo Credentials Autofill Panel */}
        <div className="lg:col-span-6 bg-slate-900 text-slate-100 rounded-2xl p-6 sm:p-8 shadow-md">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>SIH Evaluation Mode</span>
          </div>
          <h2 className="text-lg font-bold text-white">{t.demoHeading}</h2>
          <p className="text-xs text-slate-300 mt-1 mb-5">
            {t.demoSubheading}
          </p>

          <div className="space-y-3">
            {DEMO_ACCOUNTS.map((acc) => (
              <div
                key={acc.role}
                className="rounded-xl bg-white/5 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="font-semibold text-sm text-white">
                      {locale === "hi" ? acc.labelHi : acc.labelEn}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 mt-1 font-mono truncate">
                    {acc.email} / {acc.password}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {locale === "hi" ? acc.hintHi : acc.hintEn}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      handleDemoAutofill(acc.email, acc.password, false)
                    }
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition cursor-pointer"
                  >
                    {locale === "hi" ? "भरें" : "Autofill"}
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      handleDemoAutofill(acc.email, acc.password, true)
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-xs font-semibold text-white transition cursor-pointer"
                  >
                    {locale === "hi" ? "डेमो लॉगिन" : "Demo Sign In"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-white/10 flex items-start gap-2 text-xs text-slate-300">
            <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <span>
              {locale === "hi"
                ? "लंबित खाता जांचने के लिए vikram.pending@imd.gov.in (पासवर्ड: Demo@IMD2026) से लॉगिन करें।"
                : "To test Admin approval gating directly, sign in as pending trainee vikram.pending@imd.gov.in (password: Demo@IMD2026)."}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
