"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpenCheck,
  GraduationCap,
  KeyRound,
  Lock,
  LogIn,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";

type PortalRole = "TRAINEE" | "TRAINER" | "ADMIN";

interface DemoCardItem {
  id: string;
  labelEn: string;
  labelHi: string;
  email: string;
  password: string;
  hintEn: string;
  hintHi: string;
  isPendingDemo?: boolean;
}

export function RoleLoginClient({ portalRole }: { portalRole: PortalRole }) {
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
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
          expectedRole: portalRole,
        }),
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

  const handleDemoAutofill = (
    demoEmail: string,
    demoPassword: string,
    autoSubmit: boolean
  ) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    if (autoSubmit) {
      void performLogin(demoEmail, demoPassword);
    }
  };

  const primaryDemo = DEMO_ACCOUNTS.find((a) => a.role === portalRole);
  const demoItems: DemoCardItem[] = [];
  if (primaryDemo) {
    demoItems.push({
      id: primaryDemo.role,
      labelEn: primaryDemo.labelEn,
      labelHi: primaryDemo.labelHi,
      email: primaryDemo.email,
      password: primaryDemo.password,
      hintEn: primaryDemo.hintEn,
      hintHi: primaryDemo.hintHi,
    });
  }
  if (portalRole === "TRAINEE") {
    demoItems.push({
      id: "TRAINEE_PENDING",
      labelEn: "Pending Trainee (Approval Gate Test)",
      labelHi: "लंबित प्रशिक्षु (अनुमोदन जांच डेमो)",
      email: "vikram.pending@imd.gov.in",
      password: "Demo@IMD2026",
      hintEn: "Pending Nodal Officer approval • Redirects to /pending-approval",
      hintHi: "नोडल अनुमोदन लंबित • /pending-approval पर भेजता है",
      isPendingDemo: true,
    });
  }

  const portalMeta = (() => {
    switch (portalRole) {
      case "TRAINEE":
        return {
          badgeEn: "TRAINEE LEARNING PORTAL",
          badgeHi: "प्रशिक्षु शिक्षण पोर्टल",
          titleEn: "Trainee Portal Sign In",
          titleHi: "प्रशिक्षु पोर्टल साइन इन",
          subEn:
            "Access IMD courses, baseline competency assessments, and verifiable PDF/QR certificates.",
          subHi:
            "IMD पाठ्यक्रम, आधारभूत दक्षता परीक्षा और सत्यापित PDF/QR प्रमाणपत्र प्राप्त करें।",
          cardBorder: "border-[#0c2d57]/25",
          badgeClass: "bg-blue-100 text-[#0c2d57]",
          iconColor: "text-[#0c2d57]",
          buttonClass: "bg-[#0c2d57] hover:bg-[#133e75]",
          focusClass: "focus:border-[#0c2d57] focus:ring-blue-100",
          demoPanelClass: "bg-slate-900 text-slate-100",
          demoAccentClass: "bg-[#ea580c] hover:bg-[#c2410c]",
          icon: <GraduationCap className="w-4 h-4" />,
        };
      case "TRAINER":
        return {
          badgeEn: "TRAINER & FACULTY PORTAL",
          badgeHi: "प्रशिक्षक एवं संकाय पोर्टल",
          titleEn: "Trainer / Faculty Sign In",
          titleHi: "प्रशिक्षक / संकाय साइन इन",
          subEn:
            "Publish IMD courses, upload lectures & PPTs, and monitor proctored subject-wise MCQs.",
          subHi:
            "IMD पाठ्यक्रम प्रकाशित करें, व्याख्यान व PPT अपलोड करें, और MCQ परीक्षाओं की निगरानी करें।",
          cardBorder: "border-[#ea580c]/30",
          badgeClass: "bg-amber-100 text-amber-900",
          iconColor: "text-[#ea580c]",
          buttonClass: "bg-[#ea580c] hover:bg-[#c2410c]",
          focusClass: "focus:border-[#ea580c] focus:ring-amber-100",
          demoPanelClass: "bg-slate-900 text-slate-100",
          demoAccentClass: "bg-[#ea580c] hover:bg-[#c2410c]",
          icon: <BookOpenCheck className="w-4 h-4" />,
        };
      case "ADMIN":
        return {
          badgeEn: "ADMIN COMMAND & NODAL PORTAL",
          badgeHi: "प्रशासक एवं नोडल कमान पोर्टल",
          titleEn: "Nodal Admin Command Sign In",
          titleHi: "नोडल प्रशासक कमान साइन इन",
          subEn:
            "Approve trainee/faculty accounts, run AI Competency Mapping, and track live heatmaps.",
          subHi:
            "प्रशिक्षु/संकाय खाते स्वीकृत करें, दक्षता मानचित्रण चलाएं और लाइव हीटमैप देखें।",
          cardBorder: "border-emerald-700/30",
          badgeClass: "bg-slate-900 text-emerald-300 border border-emerald-500/30",
          iconColor: "text-emerald-700",
          buttonClass: "bg-slate-900 hover:bg-slate-800",
          focusClass: "focus:border-emerald-700 focus:ring-emerald-100",
          demoPanelClass: "bg-slate-950 text-slate-100 border border-emerald-500/20",
          demoAccentClass: "bg-emerald-600 hover:bg-emerald-700",
          icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
        };
    }
  })();

  const otherPortals = (
    [
      {
        role: "TRAINEE" as const,
        href: "/login/trainee",
        labelEn: "Trainee Portal",
        labelHi: "प्रशिक्षु पोर्टल",
      },
      {
        role: "TRAINER" as const,
        href: "/login/trainer",
        labelEn: "Trainer Portal",
        labelHi: "प्रशिक्षक पोर्टल",
      },
      {
        role: "ADMIN" as const,
        href: "/login/admin",
        labelEn: "Admin Portal",
        labelHi: "प्रशासक पोर्टल",
      },
    ] as const
  ).filter((p) => p.role !== portalRole);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-5">
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0c2d57] hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>
          {locale === "hi"
            ? "सभी लॉगिन पोर्टल पर वापस जाएं"
            : "Back to Portal Selection"}
        </span>
      </Link>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Role-Enforced Login Form */}
        <div
          className={`lg:col-span-6 bg-white rounded-2xl border-2 ${portalMeta.cardBorder} shadow-sm p-6 sm:p-8`}
        >
          <div className="mb-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${portalMeta.badgeClass}`}
            >
              {portalMeta.icon}
              <span>
                {locale === "hi" ? portalMeta.badgeHi : portalMeta.badgeEn}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 text-slate-900 mb-1.5">
            <KeyRound className={`w-5 h-5 ${portalMeta.iconColor}`} />
            <h1 className="text-2xl font-bold">
              {locale === "hi" ? portalMeta.titleHi : portalMeta.titleEn}
            </h1>
          </div>
          <p className="text-sm text-slate-600 mb-6">
            {locale === "hi" ? portalMeta.subHi : portalMeta.subEn}
          </p>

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
                className={`w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${portalMeta.focusClass}`}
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
                className={`w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${portalMeta.focusClass}`}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-lg text-white font-semibold py-2.5 px-4 text-sm transition shadow-sm disabled:opacity-60 cursor-pointer ${portalMeta.buttonClass}`}
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? t.signingInButton : t.signInButton}</span>
            </button>
          </form>

          {/* Signup / Restricted Notice */}
          <div className="mt-6 pt-5 border-t border-slate-100 text-sm text-slate-600">
            {portalRole === "ADMIN" ? (
              <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5">
                <Lock className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  {locale === "hi"
                    ? "प्रतिबंधित नोडल एक्सेस — पृथ्वी विज्ञान मंत्रालय द्वारा प्रावधानित"
                    : "Restricted Nodal Access — Provisioned by MoES"}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{t.noAccountPrompt}</span>
                <Link
                  href={
                    portalRole === "TRAINER"
                      ? "/signup/trainer"
                      : "/signup/trainee"
                  }
                  className="font-semibold text-[#ea580c] hover:underline"
                >
                  {portalRole === "TRAINER"
                    ? locale === "hi"
                      ? "प्रशिक्षक पंजीकरण →"
                      : "Register as Trainer →"
                    : locale === "hi"
                    ? "प्रशिक्षु पंजीकरण →"
                    : "Register as Trainee →"}
                </Link>
              </div>
            )}
          </div>

          {/* Portal Switcher */}
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-500 font-medium">
              {locale === "hi" ? "अन्य पोर्टल:" : "Switch portal:"}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {otherPortals.map((op) => (
                <Link
                  key={op.role}
                  href={op.href}
                  className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition"
                >
                  {locale === "hi" ? op.labelHi : op.labelEn}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Matching Role-Only 1-Click Demo Credentials Panel */}
        <div
          className={`lg:col-span-6 rounded-2xl p-6 sm:p-8 shadow-md ${portalMeta.demoPanelClass}`}
        >
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {locale === "hi"
                ? `SIH मूल्यांकन • ${portalRole} डेमो`
                : `SIH Evaluation • ${portalRole} Demo`}
            </span>
          </div>
          <h2 className="text-lg font-bold text-white">
            {locale === "hi"
              ? "1-क्लिक पोर्टल डेमो क्रेडेंशियल"
              : "1-Click Portal Demo Credentials"}
          </h2>
          <p className="text-xs text-slate-300 mt-1 mb-5">
            {locale === "hi"
              ? "यह पैनल केवल इस भूमिका से संबंधित सत्यापित डेमो खाते दिखाता है।"
              : "Scoped strictly to this portal role — cross-role sign-in is blocked by the API."}
          </p>

          <div className="space-y-3">
            {demoItems.map((acc) => (
              <div
                key={acc.id}
                className="rounded-xl bg-white/5 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {acc.isPendingDemo ? (
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : (
                      <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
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
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition cursor-pointer ${portalMeta.demoAccentClass}`}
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
                ? `सख्त भूमिका-आधारित लॉगिन सक्रिय है: केवल ${portalRole} खाते इस पृष्ठ से साइन इन कर सकते हैं।`
                : `Strict portal enforcement is active: only ${portalRole} accounts may sign in here.`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
