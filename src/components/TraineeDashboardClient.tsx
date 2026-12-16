"use client";

import React from "react";
import {
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export function TraineeDashboardClient({
  user,
  enrollments,
  assessments,
  certificatesCount,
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
    approvalStatus: string;
    profile: {
      qualifications: string;
      workExperience: string;
      interests: string;
      skills: string;
      baselineCompleted: boolean;
    } | null;
  };
  enrollments: Array<{
    id: string;
    status: string;
    progressPct: number;
    courseCode: string;
    courseTitle: string;
    courseTitleHi: string;
    moduleCount: number;
    competencyTitle: string | null;
    competencyTitleHi: string | null;
  }>;
  assessments: Array<{
    id: string;
    title: string;
    titleHi: string;
    subject: string;
    subjectHi: string;
    isBaseline: boolean;
    durationMin: number;
    passingScore: number;
    deadline: string | null;
    questionCount: number;
  }>;
  certificatesCount: number;
}) {
  const { locale } = useLanguage();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {locale === "hi" ? "स्वीकृत प्रशिक्षु खाता" : "APPROVED TRAINEE"} •{" "}
              {user.employeeCode || "IMD"}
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
              {enrollments.length}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "पंजीकृत पाठ्यक्रम" : "Enrolled"}
            </div>
          </div>
          <div className="rounded-xl bg-amber-50 px-4 py-2.5">
            <div className="text-lg font-bold text-amber-800">
              {assessments.length}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "मूल्यांकन" : "Quizzes"}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50 px-4 py-2.5">
            <div className="text-lg font-bold text-emerald-800">
              {certificatesCount}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "प्रमाणपत्र" : "Certs"}
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Trainee Profile Card */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-[#0c2d57]">
            <GraduationCap className="w-5 h-5 text-[#ea580c]" />
            <h2 className="font-bold text-base">
              {locale === "hi" ? "प्रशिक्षु प्रोफ़ाइल" : "Trainee Profile"}
            </h2>
          </div>

          {user.profile ? (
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
                  {locale === "hi" ? "कार्य अनुभव" : "Work Experience"}
                </dt>
                <dd className="text-slate-900 mt-0.5">
                  {user.profile.workExperience}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-500 uppercase">
                  {locale === "hi" ? "कौशल" : "Skills"}
                </dt>
                <dd className="text-slate-900 mt-0.5">{user.profile.skills}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-500 uppercase">
                  {locale === "hi" ? "रुचियां" : "Interests"}
                </dt>
                <dd className="text-slate-900 mt-0.5">
                  {user.profile.interests}
                </dd>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <span className="font-semibold text-slate-500">
                  {locale === "hi" ? "दक्षता आधारभूत स्थिति:" : "Baseline Quiz:"}
                </span>{" "}
                <span
                  className={
                    user.profile.baselineCompleted
                      ? "text-emerald-700 font-bold"
                      : "text-amber-700 font-bold"
                  }
                >
                  {user.profile.baselineCompleted
                    ? locale === "hi"
                      ? "पूर्ण"
                      : "Completed"
                    : locale === "hi"
                    ? "लंबित (चरण 2 में सक्रिय)"
                    : "Pending (Phase 2)"}
                </span>
              </div>
            </dl>
          ) : (
            <p className="text-xs text-slate-500">Profile initialized.</p>
          )}
        </div>

        {/* Enrolled Courses & Upcoming Assessments */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 text-[#0c2d57] mb-4">
              <BookOpen className="w-5 h-5 text-[#ea580c]" />
              <h2 className="font-bold text-base">
                {locale === "hi" ? "मेरे सक्रिय पाठ्यक्रम" : "Active IMD Courses"}
              </h2>
            </div>

            {enrollments.length === 0 ? (
              <p className="text-sm text-slate-500">
                {locale === "hi"
                  ? "अभी कोई नामांकन नहीं है।"
                  : "No course enrollments yet."}
              </p>
            ) : (
              <div className="space-y-3">
                {enrollments.map((enr) => (
                  <div
                    key={enr.id}
                    className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <span className="text-xs font-bold text-[#0c2d57] bg-blue-50 px-2 py-0.5 rounded">
                        {enr.courseCode}
                      </span>
                      <div className="font-semibold text-sm text-slate-900 mt-1">
                        {locale === "hi" ? enr.courseTitleHi : enr.courseTitle}
                      </div>
                      {enr.competencyTitle && (
                        <div className="text-xs text-slate-500 mt-0.5">
                          {locale === "hi"
                            ? enr.competencyTitleHi
                            : enr.competencyTitle}{" "}
                          • {enr.moduleCount}{" "}
                          {locale === "hi" ? "मॉड्यूल" : "modules"}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-[#154c8a]">
                        {enr.progressPct}% {enr.status}
                      </div>
                      <div className="w-28 h-2 bg-slate-100 rounded-full mt-1 overflow-hidden">
                        <div
                          className="h-full bg-[#15803d]"
                          style={{ width: `${enr.progressPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 text-[#0c2d57] mb-4">
              <ClipboardCheck className="w-5 h-5 text-[#ea580c]" />
              <h2 className="font-bold text-base">
                {locale === "hi"
                  ? "आगामी समयबद्ध मूल्यांकन"
                  : "Scheduled IMD Assessments & Deadlines"}
              </h2>
            </div>

            <div className="space-y-3">
              {assessments.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      {a.isBaseline && (
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[11px] font-bold">
                          {locale === "hi" ? "आधारभूत" : "BASELINE"}
                        </span>
                      )}
                      <span className="font-semibold text-sm text-slate-900">
                        {locale === "hi" ? a.titleHi : a.title}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      {a.questionCount} MCQs • {a.durationMin} min • Pass{" "}
                      {a.passingScore}%
                    </div>
                  </div>
                  {a.deadline && (
                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#ea580c] shrink-0">
                      <CalendarClock className="w-3.5 h-3.5" />
                      <span>
                        {new Date(a.deadline).toLocaleDateString(
                          locale === "hi" ? "hi-IN" : "en-IN",
                          { day: "2-digit", month: "short", year: "numeric" }
                        )}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl bg-blue-50 border border-blue-200 p-3 flex items-center gap-2 text-xs text-[#0c2d57]">
              <Award className="w-4 h-4 shrink-0" />
              <span>
                {locale === "hi"
                  ? "चरण 2 और 3 में इंटरैक्टिव आधारभूत प्रश्नोत्तरी, मॉड्यूल प्लेयर और क्यूआर प्रमाणपत्र अनलॉक होंगे।"
                  : "Interactive Baseline Quiz execution, Module Player, and QR Certificate issuance activate in Phases 2–3."}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
