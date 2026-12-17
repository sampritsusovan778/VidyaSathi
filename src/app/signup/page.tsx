"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldAlert, UserPlus } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

const IMD_DIVISIONS = [
  "Cyclone Warning Division (CWD)",
  "Radar & Observation Directorate",
  "Numerical Weather Prediction Division",
  "Agrometeorology Division, Pune",
  "Satellite Meteorology Division",
  "Regional Meteorological Centre (RMC)",
];

export default function SignupPage() {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const [role, setRole] = useState<"TRAINEE" | "TRAINER">("TRAINEE");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [department, setDepartment] = useState(IMD_DIVISIONS[0]);
  const [cadre, setCadre] = useState("Meteorological Observer");
  const [qualifications, setQualifications] = useState("");
  const [experience, setExperience] = useState("");
  const [interestsOrTags, setInterestsOrTags] = useState("");
  const [skills, setSkills] = useState("");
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
          role,
          name,
          email,
          password,
          department,
          cadre,
          qualifications,
          experience,
          interestsOrTags,
          skills,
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

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex items-center gap-2 text-[#0c2d57] mb-2">
          <UserPlus className="w-5 h-5 text-[#ea580c]" />
          <h1 className="text-2xl font-bold">{t.signupTitle}</h1>
        </div>
        <p className="text-sm text-slate-600 mb-5">{t.signupSubtitle}</p>

        <div className="mb-6 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            {locale === "hi" ? (
              <>
                नए प्रशिक्षु और प्रशिक्षक खाते <strong>PENDING</strong> स्थिति में
                बनते हैं और MoES / IMD नोडल प्रशासक द्वारा अनुमोदन तक लॉक रहते हैं।
              </>
            ) : (
              <>
                New Trainee and Trainer accounts are created in{" "}
                <strong>PENDING</strong> status and gated until approved by an
                MoES / IMD Nodal Administrator.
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
                {t.roleLabel}
              </label>
              <select
                value={role}
                onChange={(e) => {
                  const nextRole = e.target.value as "TRAINEE" | "TRAINER";
                  setRole(nextRole);
                  setCadre(
                    nextRole === "TRAINER"
                      ? "Scientist-D / Faculty"
                      : "Meteorological Observer"
                  );
                }}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#0c2d57] focus:outline-none"
              >
                <option value="TRAINEE">{t.roleTrainee}</option>
                <option value="TRAINER">{t.roleTrainer}</option>
              </select>
            </div>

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
                  locale === "hi" ? "उदा., डॉ. कविता राव" : "e.g., Dr. Kavita Rao"
                }
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0c2d57] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                {t.emailLabel}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kavita.rao@imd.gov.in"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0c2d57] focus:outline-none"
              />
            </div>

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
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0c2d57] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                {t.departmentLabel}
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#0c2d57] focus:outline-none"
              >
                {IMD_DIVISIONS.map((div) => (
                  <option key={div} value={div}>
                    {div}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                {t.cadreLabel}
              </label>
              <input
                type="text"
                required
                value={cadre}
                onChange={(e) => setCadre(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0c2d57] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                {t.qualificationsLabel}
              </label>
              <input
                type="text"
                value={qualifications}
                onChange={(e) => setQualifications(e.target.value)}
                placeholder={
                  locale === "hi"
                    ? "एम.एससी. मौसम विज्ञान / पीएच.डी."
                    : "M.Sc. Meteorology / Ph.D. Physics"
                }
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0c2d57] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                {t.experienceLabel}
              </label>
              <input
                type="text"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder={
                  role === "TRAINER"
                    ? locale === "hi"
                      ? "8 (वर्ष)"
                      : "8 (years)"
                    : locale === "hi"
                    ? "सिनॉप्टिक पूर्वानुमान में 3 वर्ष"
                    : "3 years in synoptic forecasting"
                }
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0c2d57] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                {t.interestsOrTagsLabel}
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
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0c2d57] focus:outline-none"
              />
            </div>

            {role === "TRAINEE" && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                  {t.skillsLabel}
                </label>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder={
                    locale === "hi"
                      ? "AWS अंशांकन, Python MetPy"
                      : "AWS Calibration, Python MetPy"
                  }
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0c2d57] focus:outline-none"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white font-semibold py-2.5 px-4 text-sm transition shadow-sm disabled:opacity-60 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>
              {loading ? t.creatingAccountButton : t.createAccountButton}
            </span>
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 text-sm text-slate-600 flex items-center justify-between">
          <span>{t.haveAccountPrompt}</span>
          <Link href="/login" className="font-semibold text-[#0c2d57] hover:underline">
            {t.loginLink} →
          </Link>
        </div>
      </div>
    </div>
  );
}
