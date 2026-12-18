"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpenCheck,
  GraduationCap,
  ShieldAlert,
  UserPlus,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

const IMD_DIVISIONS = [
  "Cyclone Warning Division (CWD)",
  "Radar & Observation Directorate",
  "Numerical Weather Prediction Division",
  "Agrometeorology Division, Pune",
  "Satellite Meteorology Division",
  "Regional Meteorological Centre (RMC)",
];

export function RoleSignupClient({
  portalRole,
}: {
  portalRole: "TRAINEE" | "TRAINER";
}) {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const isTrainer = portalRole === "TRAINER";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [department, setDepartment] = useState(IMD_DIVISIONS[0]);
  const [cadre, setCadre] = useState(
    isTrainer ? "Scientist-D / Faculty" : "Meteorological Observer"
  );
  const [qualifications, setQualifications] = useState("");
  const [experience, setExperience] = useState(isTrainer ? "5" : "");
  const [interestsOrTags, setInterestsOrTags] = useState("");
  const [skills, setSkills] = useState("");
  const [bio, setBio] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: portalRole,
          name,
          email,
          password,
          department,
          cadre,
          qualifications,
          experience,
          interestsOrTags,
          ...(isTrainer ? { bio } : { skills }),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      router.push(data.redirectTo || "/pending-approval");
      router.refresh();
    } catch {
      setError("Network error while registering.");
    } finally {
      setLoading(false);
    }
  };

  const theme = isTrainer
    ? {
        border: "border-[#ea580c]/30",
        badgeBg: "bg-amber-100 text-amber-900",
        iconColor: "text-[#ea580c]",
        headingColor: "text-slate-900",
        focusRing: "focus:border-[#ea580c] focus:ring-amber-100",
        submitBg: "bg-[#ea580c] hover:bg-[#c2410c]",
        loginHref: "/login/trainer",
        otherSignupHref: "/signup/trainee",
      }
    : {
        border: "border-[#0c2d57]/20",
        badgeBg: "bg-blue-100 text-[#0c2d57]",
        iconColor: "text-[#0c2d57]",
        headingColor: "text-[#0c2d57]",
        focusRing: "focus:border-[#0c2d57] focus:ring-blue-100",
        submitBg: "bg-[#0c2d57] hover:bg-[#133e75]",
        loginHref: "/login/trainee",
        otherSignupHref: "/signup/trainer",
      };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-4">
      <Link
        href="/signup"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0c2d57] hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>
          {locale === "hi"
            ? "पंजीकरण प्रवेशद्वार पर वापस जाएं"
            : "Back to Registration Gateway"}
        </span>
      </Link>

      <div
        className={`bg-white rounded-2xl border-2 ${theme.border} shadow-sm p-6 sm:p-8`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${theme.badgeBg}`}
          >
            {isTrainer ? (
              <BookOpenCheck className="w-3.5 h-3.5" />
            ) : (
              <GraduationCap className="w-3.5 h-3.5" />
            )}
            <span>
              {isTrainer
                ? locale === "hi"
                  ? "प्रशिक्षक / संकाय पंजीकरण"
                  : "TRAINER / FACULTY REGISTRATION"
                : locale === "hi"
                ? "प्रशिक्षु पंजीकरण"
                : "TRAINEE REGISTRATION"}
            </span>
          </span>

          <Link
            href={theme.otherSignupHref}
            className="text-xs font-semibold text-slate-600 hover:text-[#0c2d57] hover:underline"
          >
            {isTrainer
              ? locale === "hi"
                ? "प्रशिक्षु के रूप में पंजीकरण करें →"
                : "Register as Trainee instead →"
              : locale === "hi"
              ? "प्रशिक्षक के रूप में पंजीकरण करें →"
              : "Register as Trainer instead →"}
          </Link>
        </div>

        <h1 className={`text-2xl font-bold mb-1 ${theme.headingColor}`}>
          {isTrainer
            ? locale === "hi"
              ? "IMD संकाय / प्रशिक्षक खाता बनाएं"
              : "Create IMD Trainer / Faculty Account"
            : locale === "hi"
            ? "IMD प्रशिक्षु खाता बनाएं"
            : "Create IMD Trainee Account"}
        </h1>
        <p className="text-sm text-slate-600 mb-5">
          {isTrainer
            ? locale === "hi"
              ? "पाठ्यक्रम, लाइब्रेरी सामग्री और समयबद्ध MCQ परीक्षाएं प्रकाशित करने के लिए अपनी विशेषज्ञता प्रोफ़ाइल दर्ज करें।"
              : "Submit your faculty expertise profile to publish IMD courses, library resources, and subject-wise assessments."
            : locale === "hi"
            ? "व्यक्तिगत शिक्षण पथ, आधारभूत दक्षता क्विज़ और सत्यापित प्रमाणपत्रों के लिए अपनी प्रोफ़ाइल दर्ज करें।"
            : "Register your operational profile to access personalized IMD learning paths, baseline quizzes, and verifiable certificates."}
        </p>

        <div className="mb-6 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            {locale === "hi" ? (
              <>
                यह खाता <strong>PENDING</strong> स्थिति में बनेगा और MoES / IMD
                नोडल प्रशासक द्वारा अनुमोदन तक लॉक रहेगा।
              </>
            ) : (
              <>
                This account starts in <strong>PENDING</strong> status and
                remains gated until approved by an MoES / IMD Nodal
                Administrator.
              </>
            )}
          </span>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                {t.fullNameLabel}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  isTrainer
                    ? locale === "hi"
                      ? "उदा., डॉ. कविता राव"
                      : "e.g., Dr. Kavita Rao"
                    : locale === "hi"
                    ? "उदा., राजेश शर्मा"
                    : "e.g., Rajesh Sharma"
                }
                className={`w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${theme.focusRing}`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                {t.emailLabel}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  isTrainer ? "kavita.rao@imd.gov.in" : "rajesh.sharma@imd.gov.in"
                }
                className={`w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${theme.focusRing}`}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                {t.passwordLabel}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  locale === "hi" ? "न्यूनतम 6 अक्षर" : "Min 6 characters"
                }
                className={`w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${theme.focusRing}`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                {t.departmentLabel}
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={`w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 ${theme.focusRing}`}
              >
                {IMD_DIVISIONS.map((div) => (
                  <option key={div} value={div}>
                    {div}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                {t.cadreLabel}
              </label>
              <input
                type="text"
                required
                value={cadre}
                onChange={(e) => setCadre(e.target.value)}
                className={`w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${theme.focusRing}`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                {isTrainer
                  ? locale === "hi"
                    ? "शैक्षणिक योग्यता"
                    : "Academic Qualifications"
                  : t.qualificationsLabel}
              </label>
              <input
                type="text"
                value={qualifications}
                onChange={(e) => setQualifications(e.target.value)}
                placeholder={
                  isTrainer
                    ? locale === "hi"
                      ? "पीएच.डी. वायुमंडलीय विज्ञान, आईआईटी दिल्ली"
                      : "Ph.D. Atmospheric Sciences, IIT Delhi"
                    : locale === "hi"
                    ? "एम.एससी. भौतिकी / मौसम विज्ञान"
                    : "M.Sc. Physics / Meteorology"
                }
                className={`w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${theme.focusRing}`}
              />
            </div>
          </div>

          {isTrainer ? (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                    {locale === "hi"
                      ? "अनुभव (वर्षों में)"
                      : "Years of Experience"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    required
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className={`w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${theme.focusRing}`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                    {locale === "hi"
                      ? "विषय विशेषज्ञता टैग"
                      : "Subject Expertise Tags"}
                  </label>
                  <input
                    type="text"
                    value={interestsOrTags}
                    onChange={(e) => setInterestsOrTags(e.target.value)}
                    placeholder={
                      locale === "hi"
                        ? "डॉप्लर रडार, NWP WRF, चक्रवात पूर्वानुमान"
                        : "Doppler Radar, NWP WRF, Tropical Cyclones"
                    }
                    className={`w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${theme.focusRing}`}
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    {locale === "hi"
                      ? "ये टैग प्रशासक के दक्षता मानचित्रण इंजन को संचालित करते हैं।"
                      : "These expertise tags power the Admin Competency Mapping engine."}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                  {locale === "hi" ? "संक्षिप्त संकाय परिचय" : "Short Faculty Bio"}
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={
                    locale === "hi"
                      ? "अपने शोध, परिचालन मौसम विज्ञान अनुभव और प्रशिक्षण क्षेत्रों का संक्षिप्त विवरण लिखें..."
                      : "Summarize your operational meteorology background, research focus, and IMD training specialties..."
                  }
                  className={`w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 ${theme.focusRing}`}
                />
              </div>
            </>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                  {locale === "hi" ? "कार्य अनुभव" : "Work Experience"}
                </label>
                <input
                  type="text"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  placeholder={
                    locale === "hi"
                      ? "सिनॉप्टिक पूर्वानुमान में 3 वर्ष"
                      : "3 years in synoptic forecasting"
                  }
                  className={`w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${theme.focusRing}`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                  {locale === "hi" ? "सीखने की रुचियां" : "Learning Interests"}
                </label>
                <input
                  type="text"
                  value={interestsOrTags}
                  onChange={(e) => setInterestsOrTags(e.target.value)}
                  placeholder={
                    locale === "hi"
                      ? "डॉप्लर रडार, उष्णकटिबंधीय चक्रवात"
                      : "Doppler Radar, Tropical Cyclones"
                  }
                  className={`w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${theme.focusRing}`}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                  {locale === "hi"
                    ? "मुख्य मौसम विज्ञान और तकनीकी कौशल"
                    : "Core Meteorological & Technical Skills"}
                </label>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder={
                    locale === "hi"
                      ? "AWS अंशांकन, Python MetPy, सिनॉप्टिक चार्टिंग"
                      : "AWS Calibration, Python MetPy, Synoptic Charting"
                  }
                  className={`w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${theme.focusRing}`}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-lg text-white font-semibold py-2.5 px-4 text-sm transition shadow-sm disabled:opacity-60 cursor-pointer ${theme.submitBg}`}
          >
            <UserPlus className="w-4 h-4" />
            <span>
              {loading
                ? t.creatingAccountButton
                : isTrainer
                ? locale === "hi"
                  ? "प्रशिक्षक खाता बनाएं"
                  : "Create Trainer Account"
                : locale === "hi"
                ? "प्रशिक्षु खाता बनाएं"
                : "Create Trainee Account"}
            </span>
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 text-sm text-slate-600 flex flex-wrap items-center justify-between gap-2">
          <span>{t.haveAccountPrompt}</span>
          <Link
            href={theme.loginHref}
            className={`font-semibold hover:underline ${theme.iconColor}`}
          >
            {isTrainer
              ? locale === "hi"
                ? "प्रशिक्षक साइन इन पर जाएं →"
                : "Go to Trainer Sign In →"
              : locale === "hi"
              ? "प्रशिक्षु साइन इन पर जाएं →"
              : "Go to Trainee Sign In →"}
          </Link>
        </div>
      </div>
    </div>
  );
}
