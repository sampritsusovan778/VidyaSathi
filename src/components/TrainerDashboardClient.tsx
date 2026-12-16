"use client";

import React from "react";
import {
  BookOpen,
  CheckCircle2,
  FileText,
  FolderKanban,
  Star,
  Video,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export function TrainerDashboardClient({
  user,
  courses,
  resources,
}: {
  user: {
    name: string;
    nameHi: string | null;
    email: string;
    department: string;
    departmentHi: string | null;
    cadre: string;
    cadreHi: string | null;
    employeeCode: string | null;
    profile: {
      qualifications: string;
      experienceYears: number;
      subjectExpertiseTags: string;
      rating: number;
      bio: string | null;
      bioHi: string | null;
    } | null;
  };
  courses: Array<{
    id: string;
    code: string;
    title: string;
    titleHi: string;
    level: string;
    durationHours: number;
    moduleCount: number;
    enrollmentCount: number;
  }>;
  resources: Array<{
    id: string;
    title: string;
    titleHi: string;
    resourceType: string;
    subject: string;
    subjectHi: string;
    fileSizeLabel: string | null;
  }>;
}) {
  const { locale } = useLanguage();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Trainer Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {locale === "hi" ? "स्वीकृत प्रशिक्षक संकाय" : "APPROVED TRAINER"} •{" "}
              {user.employeeCode || "IMD-FAC"}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0c2d57]">
            {locale === "hi" && user.nameHi ? user.nameHi : user.name}
          </h1>
          <p className="text-sm text-slate-600">
            {locale === "hi" && user.cadreHi ? user.cadreHi : user.cadre} •{" "}
            {locale === "hi" && user.departmentHi
              ? user.departmentHi
              : user.department}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-blue-50 px-4 py-2.5">
            <div className="text-lg font-bold text-[#0c2d57]">
              {courses.length}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "निर्मित पाठ्यक्रम" : "Courses"}
            </div>
          </div>
          <div className="rounded-xl bg-purple-50 px-4 py-2.5">
            <div className="text-lg font-bold text-purple-800">
              {resources.length}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "पुस्तकालय सामग्री" : "Library Assets"}
            </div>
          </div>
          <div className="rounded-xl bg-amber-50 px-4 py-2.5">
            <div className="text-lg font-bold text-amber-800 inline-flex items-center gap-1">
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
              {user.profile?.rating.toFixed(1) ?? "4.8"}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "रेटिंग" : "Rating"}
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-base text-[#0c2d57]">
            {locale === "hi" ? "संकाय विशेषज्ञता" : "Faculty Credentials"}
          </h2>
          {user.profile && (
            <dl className="space-y-3 text-xs">
              <div>
                <dt className="font-semibold text-slate-500 uppercase">
                  {locale === "hi" ? "योग्यता" : "Qualifications"}
                </dt>
                <dd className="text-slate-900 mt-0.5">
                  {user.profile.qualifications}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-500 uppercase">
                  {locale === "hi" ? "अनुभव" : "Experience"}
                </dt>
                <dd className="text-slate-900 mt-0.5">
                  {user.profile.experienceYears}{" "}
                  {locale === "hi" ? "वर्ष" : "years"}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-500 uppercase">
                  {locale === "hi" ? "विषय विशेषज्ञता" : "Subject Expertise"}
                </dt>
                <dd className="text-slate-900 mt-0.5">
                  {user.profile.subjectExpertiseTags}
                </dd>
              </div>
              {user.profile.bio && (
                <div>
                  <dt className="font-semibold text-slate-500 uppercase">
                    {locale === "hi" ? "परिचय" : "Bio"}
                  </dt>
                  <dd className="text-slate-700 mt-0.5 leading-relaxed">
                    {locale === "hi" && user.profile.bioHi
                      ? user.profile.bioHi
                      : user.profile.bio}
                  </dd>
                </div>
              )}
            </dl>
          )}
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 text-[#0c2d57] mb-4">
              <BookOpen className="w-5 h-5 text-[#ea580c]" />
              <h2 className="font-bold text-base">
                {locale === "hi"
                  ? "मेरे द्वारा संचालित पाठ्यक्रम"
                  : "Authored IMD Courses"}
              </h2>
            </div>

            <div className="space-y-3">
              {courses.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <span className="text-xs font-bold bg-blue-50 text-[#0c2d57] px-2 py-0.5 rounded">
                      {c.code}
                    </span>
                    <div className="font-semibold text-sm text-slate-900 mt-1">
                      {locale === "hi" ? c.titleHi : c.title}
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 shrink-0">
                    {c.moduleCount} {locale === "hi" ? "मॉड्यूल" : "modules"} •{" "}
                    {c.enrollmentCount}{" "}
                    {locale === "hi" ? "प्रशिक्षु" : "enrolled"}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 text-[#0c2d57] mb-4">
              <FolderKanban className="w-5 h-5 text-[#ea580c]" />
              <h2 className="font-bold text-base">
                {locale === "hi"
                  ? "प्रशिक्षक पुस्तकालय संसाधन"
                  : "Trainer Library Resources (Videos, PPTs, PDFs)"}
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {resources.map((res) => (
                <div
                  key={res.id}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-start gap-3"
                >
                  {res.resourceType === "VIDEO" ? (
                    <Video className="w-4 h-4 text-[#ea580c] shrink-0 mt-0.5" />
                  ) : (
                    <FileText className="w-4 h-4 text-[#0c2d57] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#154c8a]">
                      {res.resourceType} •{" "}
                      {locale === "hi" ? res.subjectHi : res.subject}
                    </div>
                    <div className="font-semibold text-xs text-slate-900 mt-0.5">
                      {locale === "hi" ? res.titleHi : res.title}
                    </div>
                    {res.fileSizeLabel && (
                      <div className="text-[11px] text-slate-500 mt-1">
                        {res.fileSizeLabel}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
