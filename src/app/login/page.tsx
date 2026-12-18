"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  GraduationCap,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export default function LoginGatewayPage() {
  const { locale, t } = useLanguage();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#0c2d57] text-xs font-bold">
          <KeyRound className="w-3.5 h-3.5 text-[#ea580c]" />
          <span>
            {locale === "hi"
              ? "भूमिका-आधारित सुरक्षित प्रमाणीकरण"
              : "Role-Separated Secure Authentication"}
          </span>
        </div>
        <h1 className="text-3xl font-extrabold text-[#0c2d57]">
          {locale === "hi" ? "अपना पोर्टल चुनें" : "Choose Your Portal"}
        </h1>
        <p className="text-sm text-slate-600">
          {locale === "hi"
            ? "MoES / IMD भूमिका-आधारित डैशबोर्ड और समर्पित डेमो क्रेडेंशियल तक पहुंचने के लिए अपना पोर्टल चुनें।"
            : "Select your dedicated MoES / IMD portal to sign in with strict role enforcement and 1-click evaluation credentials."}
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Trainee Portal Card */}
        <div className="bg-white rounded-2xl border-2 border-[#0c2d57]/20 shadow-sm hover:shadow-md transition p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#0c2d57] flex items-center justify-center">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-100 text-[#0c2d57] text-[11px] font-bold">
              {locale === "hi" ? "प्रशिक्षु" : "TRAINEE"}
            </div>
            <h2 className="text-xl font-bold text-[#0c2d57]">
              {locale === "hi" ? "प्रशिक्षु शिक्षण पोर्टल" : "Trainee Portal"}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {locale === "hi"
                ? "आधारभूत कौशल-अंतर क्विज़, अनुशंसित IMD पाठ्यक्रम, प्रॉक्टर्ड MCQ और सत्यापित PDF/QR प्रमाणपत्र।"
                : "Take baseline skill-gap assessments, enroll in IMD courses, complete proctored MCQs, and earn QR certificates."}
            </p>
          </div>
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <Link
              href="/login/trainee"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0c2d57] hover:bg-[#133e75] text-white text-sm font-semibold transition"
            >
              <span>
                {locale === "hi"
                  ? "प्रशिक्षु पोर्टल में साइन इन"
                  : "Sign In to Trainee Portal"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div className="text-center text-xs text-slate-500">
              <Link
                href="/signup/trainee"
                className="font-semibold text-[#0c2d57] hover:underline"
              >
                {locale === "hi" ? "नया प्रशिक्षु पंजीकरण →" : "New Trainee? Register →"}
              </Link>
            </div>
          </div>
        </div>

        {/* Trainer Portal Card */}
        <div className="bg-white rounded-2xl border-2 border-[#ea580c]/30 shadow-sm hover:shadow-md transition p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-[#ea580c] flex items-center justify-center">
              <BookOpenCheck className="w-6 h-6" />
            </div>
            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
              {locale === "hi" ? "प्रशिक्षक / संकाय" : "TRAINER / FACULTY"}
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              {locale === "hi" ? "प्रशिक्षक एवं संकाय पोर्टल" : "Trainer Portal"}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {locale === "hi"
                ? "पाठ्यक्रम एवं मॉड्यूल बनाएं, व्याख्यान लाइब्रेरी साझा करें, समयबद्ध MCQ परीक्षाएं प्रकाशित करें और अखंडता लॉग देखें।"
                : "Author IMD courses, upload shared library lectures & PPTs, publish proctored MCQs, and monitor trainee integrity."}
            </p>
          </div>
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <Link
              href="/login/trainer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-sm font-semibold transition"
            >
              <span>
                {locale === "hi"
                  ? "प्रशिक्षक पोर्टल में साइन इन"
                  : "Sign In to Trainer Portal"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div className="text-center text-xs text-slate-500">
              <Link
                href="/signup/trainer"
                className="font-semibold text-[#ea580c] hover:underline"
              >
                {locale === "hi" ? "नया संकाय पंजीकरण →" : "New Faculty? Register →"}
              </Link>
            </div>
          </div>
        </div>

        {/* Admin Portal Card */}
        <div className="bg-slate-900 text-slate-100 rounded-2xl border border-slate-800 shadow-sm hover:shadow-md transition p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
              {locale === "hi" ? "नोडल प्रशासक" : "NODAL ADMIN"}
            </div>
            <h2 className="text-xl font-bold text-white">
              {locale === "hi"
                ? "प्रशासक कमान पोर्टल"
                : "Admin Command Portal"}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {locale === "hi"
                ? "खातों की स्वीकृति, AI दक्षता मानचित्रण, लाइव प्रभाग हीटमैप, CSV रिपोर्ट और मुख्यपृष्ठ सूचना CMS प्रबंधित करें।"
                : "Manage user approvals, AI Competency Mapping, live division heatmaps, CSV analytics, and Homepage CMS notices."}
            </p>
          </div>
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <Link
              href="/login/admin"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
            >
              <span>
                {locale === "hi"
                  ? "प्रशासक पोर्टल में साइन इन"
                  : "Sign In to Admin Portal"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div className="text-center text-xs text-slate-400">
              {locale === "hi"
                ? "MoES आंतरिक नोडल अधिकारी एक्सेस"
                : "MoES Internal Nodal Access Only"}
            </div>
          </div>
        </div>
      </div>

      <div className="text-center text-sm text-slate-600 pt-2">
        <span>{t.noAccountPrompt} </span>
        <Link
          href="/signup"
          className="font-semibold text-[#ea580c] hover:underline"
        >
          {t.signupLink} →
        </Link>
      </div>
    </div>
  );
}
