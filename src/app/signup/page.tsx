"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  GraduationCap,
  Lock,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export default function SignupGatewayPage() {
  const { locale, t } = useLanguage();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#0c2d57] text-xs font-bold">
          <UserPlus className="w-3.5 h-3.5 text-[#ea580c]" />
          <span>
            {locale === "hi"
              ? "क्षमता निर्माण पंजीकरण प्रवेशद्वार"
              : "Capacity Connect Registration Gateway"}
          </span>
        </div>
        <h1 className="text-3xl font-extrabold text-[#0c2d57]">
          {locale === "hi"
            ? "पंजीकरण पोर्टल चुनें"
            : "Select Your Registration Portal"}
        </h1>
        <p className="text-sm text-slate-600">
          {locale === "hi"
            ? "प्रशिक्षु और संकाय खाते प्रशासनिक अनुमोदन तक PENDING स्थिति में बनते हैं। नोडल प्रशासक खाते आंतरिक रूप से प्रावधानित होते हैं।"
            : "Trainee and Trainer accounts are created in PENDING status pending Nodal Officer approval. Admin accounts are provisioned internally by MoES."}
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Card 1: Trainee Registration */}
        <div className="bg-white rounded-2xl border-2 border-[#0c2d57]/20 shadow-sm hover:shadow-md transition p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#0c2d57] flex items-center justify-center">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-100 text-[#0c2d57] text-[11px] font-bold">
              {locale === "hi" ? "प्रशिक्षु पोर्टल" : "TRAINEE PORTAL"}
            </div>
            <h2 className="text-xl font-bold text-[#0c2d57]">
              {locale === "hi" ? "प्रशिक्षु पंजीकरण" : "Trainee Registration"}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {locale === "hi"
                ? "आईएमडी अधिकारियों, मौसम पर्यवेक्षकों और वैज्ञानिकों के लिए जो आधारभूत दक्षता क्विज़, पाठ्यक्रम नामांकन और QR प्रमाणपत्र प्राप्त करना चाहते हैं।"
                : "For IMD Officials, Meteorological Observers, and Scientists enrolling in competency-mapped training, assessments, and verifiable certificates."}
            </p>
          </div>
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <Link
              href="/signup/trainee"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0c2d57] hover:bg-[#133e75] text-white text-sm font-semibold transition"
            >
              <span>
                {locale === "hi"
                  ? "प्रशिक्षु के रूप में पंजीकरण करें"
                  : "Register as Trainee"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div className="text-center text-xs text-slate-500">
              <Link
                href="/login/trainee"
                className="font-semibold text-[#0c2d57] hover:underline"
              >
                {locale === "hi"
                  ? "प्रशिक्षु साइन इन पर जाएं"
                  : "Already registered? Trainee Sign In"}
              </Link>
            </div>
          </div>
        </div>

        {/* Card 2: Trainer / Faculty Registration */}
        <div className="bg-white rounded-2xl border-2 border-[#ea580c]/30 shadow-sm hover:shadow-md transition p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-[#ea580c] flex items-center justify-center">
              <BookOpenCheck className="w-6 h-6" />
            </div>
            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
              {locale === "hi" ? "प्रशिक्षक एवं संकाय" : "TRAINER / FACULTY"}
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              {locale === "hi"
                ? "प्रशिक्षक / संकाय पंजीकरण"
                : "Trainer / Faculty Registration"}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {locale === "hi"
                ? "विषय विशेषज्ञों और वरिष्ठ संकाय के लिए जो पाठ्यक्रम मॉड्यूल, संसाधन लाइब्रेरी और समयबद्ध MCQ परीक्षाएं तैयार व मॉनिटर करते हैं।"
                : "For Subject Matter Experts authoring IMD courses, shared library materials, timed proctored MCQs, and competency-mapped instruction."}
            </p>
          </div>
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <Link
              href="/signup/trainer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-sm font-semibold transition"
            >
              <span>
                {locale === "hi"
                  ? "प्रशिक्षक के रूप में पंजीकरण करें"
                  : "Register as Trainer"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div className="text-center text-xs text-slate-500">
              <Link
                href="/login/trainer"
                className="font-semibold text-[#ea580c] hover:underline"
              >
                {locale === "hi"
                  ? "प्रशिक्षक साइन इन पर जाएं"
                  : "Already registered? Trainer Sign In"}
              </Link>
            </div>
          </div>
        </div>

        {/* Card 3: Admin / Nodal Officer Portal */}
        <div className="bg-slate-900 text-slate-100 rounded-2xl border border-slate-800 shadow-sm hover:shadow-md transition p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
              <Lock className="w-3 h-3" />
              <span>
                {locale === "hi" ? "प्रतिबंधित नोडल एक्सेस" : "INTERNAL PROVISIONING"}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white">
              {locale === "hi"
                ? "प्रशासक / नोडल अधिकारी पोर्टल"
                : "Admin / Nodal Officer Portal"}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {locale === "hi"
                ? "MoES और IMD नोडल प्रशासक खाते आंतरिक रूप से प्रावधानित किए जाते हैं (सार्वजनिक पंजीकरण उपलब्ध नहीं है)। अनुमोदन, दक्षता मानचित्रण और एनालिटिक्स के लिए सीधे लॉगिन करें।"
                : "MoES & IMD Nodal Officer accounts are provisioned internally with no public registration. Sign in directly for user approvals, competency mapping, and live heatmaps."}
            </p>
          </div>
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <Link
              href="/login/admin"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
            >
              <span>
                {locale === "hi"
                  ? "प्रशासक पोर्टल पर साइन इन करें"
                  : "Go to Admin Sign In"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <div className="text-center text-xs text-slate-400">
              {locale === "hi"
                ? "सार्वजनिक साइन-अप अक्षम है"
                : "Public self-registration disabled"}
            </div>
          </div>
        </div>
      </div>

      <div className="text-center text-sm text-slate-600 pt-2">
        <span>{t.haveAccountPrompt} </span>
        <Link
          href="/login"
          className="font-semibold text-[#0c2d57] hover:underline"
        >
          {t.loginLink} →
        </Link>
      </div>
    </div>
  );
}
