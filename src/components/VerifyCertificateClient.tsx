"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  CheckCircle2,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export function VerifyCertificateClient({
  searchedCode,
  certificate,
}: {
  searchedCode: string | null;
  certificate: {
    certificateCode: string;
    scorePct: number;
    issuedAt: string;
    userName: string;
    userNameHi: string | null;
    department: string;
    departmentHi: string | null;
    cadre: string;
    cadreHi: string | null;
    employeeCode: string | null;
    courseCode: string;
    courseTitle: string;
    courseTitleHi: string;
    courseSubject: string;
    trainerName: string;
  } | null;
}) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [inputCode, setInputCode] = useState(searchedCode ?? "");

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputCode.trim();
    if (!cleaned) return;
    router.push(`/verify/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-[#0c2d57]">
          <QrCode className="w-6 h-6 text-[#ea580c]" />
          <h1 className="text-2xl font-bold">
            {locale === "hi"
              ? "MoES / IMD प्रमाणपत्र सत्यापन"
              : "MoES / IMD Certificate Verification"}
          </h1>
        </div>
        <p className="text-sm text-slate-600">
          {locale === "hi"
            ? "सत्यापित करने के लिए प्रमाणपत्र आईडी दर्ज करें या क्यूआर कोड स्कैन करें।"
            : "Verify any VidyaSathi — Capacity Connect certificate against live MoES & IMD completion records."}
        </p>

        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="IMD-CERT-2026-8421"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:border-[#0c2d57] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#0c2d57] hover:bg-[#133e75] text-white text-sm font-semibold cursor-pointer"
          >
            {locale === "hi" ? "सत्यापित करें" : "Verify ID"}
          </button>
        </form>

        <div className="text-xs text-slate-500">
          {locale === "hi" ? "उदाहरण प्रमाणपत्र आईडी:" : "Sample seeded ID:"}{" "}
          <Link
            href="/verify/IMD-CERT-2026-8421"
            className="font-mono font-semibold text-[#ea580c] hover:underline"
          >
            IMD-CERT-2026-8421
          </Link>
        </div>
      </div>

      {searchedCode && certificate && (
        <div className="bg-white rounded-2xl border-2 border-emerald-500 p-6 sm:p-8 shadow-md space-y-5">
          <div className="flex items-center gap-3 text-emerald-700">
            <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider">
                {locale === "hi" ? "सत्यापित एवं वैध" : "VERIFIED & AUTHENTIC"}
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 font-mono">
                {certificate.certificateCode}
              </h2>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 rounded-xl bg-slate-50 border border-slate-200 p-5 text-sm">
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase">
                {locale === "hi" ? "प्रशिक्षु नाम" : "Recipient"}
              </div>
              <div className="font-bold text-slate-900 mt-0.5">
                {locale === "hi" && certificate.userNameHi
                  ? certificate.userNameHi
                  : certificate.userName}
              </div>
              <div className="text-xs text-slate-600">
                {locale === "hi" && certificate.cadreHi
                  ? certificate.cadreHi
                  : certificate.cadre}{" "}
                {certificate.employeeCode ? `• ${certificate.employeeCode}` : ""}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase">
                {locale === "hi" ? "प्रभाग / विभाग" : "Division"}
              </div>
              <div className="font-semibold text-slate-900 mt-0.5">
                {locale === "hi" && certificate.departmentHi
                  ? certificate.departmentHi
                  : certificate.department}
              </div>
            </div>

            <div className="sm:col-span-2 pt-2 border-t border-slate-200">
              <div className="text-xs font-semibold text-slate-500 uppercase">
                {locale === "hi" ? "पूर्ण किया गया पाठ्यक्रम" : "Completed Course"}
              </div>
              <div className="font-bold text-[#0c2d57] mt-0.5">
                {certificate.courseCode}:{" "}
                {locale === "hi"
                  ? certificate.courseTitleHi
                  : certificate.courseTitle}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase">
                {locale === "hi" ? "मूल्यांकन स्कोर" : "Qualifying Score"}
              </div>
              <div className="font-bold text-emerald-700 mt-0.5 inline-flex items-center gap-1">
                <Award className="w-4 h-4" />
                {certificate.scorePct}%
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase">
                {locale === "hi" ? "जारी तिथि" : "Issued Date"}
              </div>
              <div className="font-semibold text-slate-900 mt-0.5">
                {new Date(certificate.issuedAt).toLocaleDateString(
                  locale === "hi" ? "hi-IN" : "en-IN",
                  { day: "2-digit", month: "short", year: "numeric" }
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-emerald-800 font-medium">
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {locale === "hi"
                ? `संकाय: ${certificate.trainerName} • पृथ्वी विज्ञान मंत्रालय / IMD डेटाबेस से सत्यापित`
                : `Issued under Faculty ${certificate.trainerName} • Confirmed in MoES/IMD Capacity Connect registry.`}
            </span>
          </div>
        </div>
      )}

      {searchedCode && !certificate && (
        <div className="bg-red-50 rounded-2xl border-2 border-red-300 p-6 flex items-start gap-3">
          <ShieldAlert className="w-7 h-7 text-red-700 shrink-0" />
          <div>
            <h2 className="font-bold text-lg text-red-900">
              {locale === "hi"
                ? "प्रमाणपत्र नहीं मिला / अमान्य आईडी"
                : "Certificate Not Found"}
            </h2>
            <p className="text-sm text-red-700 mt-1">
              {locale === "hi"
                ? `आईडी "${searchedCode}" हमारे डेटाबेस में मौजूद नहीं है।`
                : `No issued certificate matching "${searchedCode}" was found in the MoES/IMD registry.`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
