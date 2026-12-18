"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  ExternalLink,
  FileText,
  FolderKanban,
  GraduationCap,
  Lock,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import {
  ResourceViewerModal,
  type ViewerResourceItem,
} from "./ResourceViewerModal";
import { formatEnumLabel } from "@/lib/format";
import type { CompetencyStatus, RecommendedCourse } from "@/lib/competency";

type TabKey = "OVERVIEW" | "CATALOG" | "ASSESSMENTS" | "LIBRARY" | "PROFILE";

interface CourseItem {
  id: string;
  code: string;
  title: string;
  titleHi: string;
  description: string;
  descriptionHi: string;
  subject: string;
  subjectHi: string;
  level: string;
  durationHours: number;
  trainerName: string;
  trainerNameHi: string | null;
  trainerRating: number;
  competencyTitle: string | null;
  competencyTitleHi: string | null;
  moduleCount: number;
  feedbackCount: number;
  enrollment: {
    id: string;
    status: string;
    progressPct: number;
  } | null;
}

export function TraineeDashboardClient({
  user,
  competencyProfile,
  baselineAssessmentId,
  courses: initialCourses,
  assessments,
  libraryResources,
  certificatesCount,
  earnedCertificates,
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
      workExperience: string;
      interests: string;
      skills: string;
      certificates: string[];
      baselineCompleted: boolean;
    };
  };
  competencyProfile: {
    hasBaseline: boolean;
    baselineScore: number | null;
    baselineDate: string | null;
    competencies: CompetencyStatus[];
    recommendations: RecommendedCourse[];
  };
  baselineAssessmentId: string | null;
  courses: CourseItem[];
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
    isExpired: boolean;
    questionCount: number;
    courseCode: string | null;
    lastScore: number | null;
    lastPassed: boolean | null;
  }>;
  libraryResources: Array<{
    id: string;
    title: string;
    titleHi: string;
    resourceType: string;
    subject: string;
    subjectHi: string;
    url: string;
    description: string;
    descriptionHi: string;
    fileSizeLabel: string | null;
    trainerName: string;
    trainerNameHi: string | null;
    courseCode: string | null;
  }>;
  certificatesCount: number;
  earnedCertificates: Array<{
    certificateCode: string;
    scorePct: number;
    issuedAt: string;
    courseCode: string;
    courseTitle: string;
    courseTitleHi: string;
  }>;
}) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("OVERVIEW");
  const [courses, setCourses] = useState<CourseItem[]>(initialCourses);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  // Catalog filters
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Library filters
  const [libSubject, setLibSubject] = useState("ALL");
  const [libType, setLibType] = useState("ALL");
  const [previewResource, setPreviewResource] =
    useState<ViewerResourceItem | null>(null);

  // Profile editor state
  const [qualifications, setQualifications] = useState(
    user.profile.qualifications
  );
  const [workExperience, setWorkExperience] = useState(
    user.profile.workExperience
  );
  const [interests, setInterests] = useState(user.profile.interests);
  const [skills, setSkills] = useState(user.profile.skills);
  const [certificates, setCertificates] = useState<string[]>(
    user.profile.certificates
  );
  const [newCert, setNewCert] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingCert, setUploadingCert] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const subjects = Array.from(new Set(courses.map((c) => c.subject)));
  const libSubjects = Array.from(new Set(libraryResources.map((r) => r.subject)));

  const handleEnroll = async (courseId: string) => {
    setEnrollingId(courseId);
    try {
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId }),
      });
      if (res.ok) {
        const data = await res.json();
        setCourses((prev) =>
          prev.map((c) =>
            c.id === courseId
              ? {
                  ...c,
                  enrollment: {
                    id: data.enrollment.id,
                    status: data.enrollment.status,
                    progressPct: data.enrollment.progressPct,
                  },
                }
              : c
          )
        );
        router.refresh();
      }
    } finally {
      setEnrollingId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await fetch("/api/trainee/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          qualifications,
          workExperience,
          interests,
          skills,
          certificates,
        }),
      });
      if (res.ok) {
        setProfileMsg(
          locale === "hi"
            ? "प्रशिक्षु प्रोफ़ाइल सफलतापूर्वक सहेजी गई।"
            : "Trainee profile saved to database."
        );
        router.refresh();
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCertUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCert(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        setCertificates((prev) => [...prev, `${file.name} (${data.url})`]);
      }
    } finally {
      setUploadingCert(false);
    }
  };

  const enrolledCourses = courses.filter((c) => c.enrollment !== null);

  const filteredCatalog = courses.filter((c) => {
    if (subjectFilter !== "ALL" && c.subject !== subjectFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.titleHi.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredLibrary = libraryResources.filter((r) => {
    if (libSubject !== "ALL" && r.subject !== libSubject) return false;
    if (libType !== "ALL" && r.resourceType !== libType) return false;
    return true;
  });

  const tabs: Array<{ key: TabKey; labelEn: string; labelHi: string }> = [
    { key: "OVERVIEW", labelEn: "Learning Path & Gaps", labelHi: "अध्ययन पथ और दक्षता" },
    { key: "CATALOG", labelEn: "IMD Course Catalog", labelHi: "पाठ्यक्रम सूची" },
    { key: "ASSESSMENTS", labelEn: "MCQ Assessments", labelHi: "समयबद्ध परीक्षाएं" },
    { key: "LIBRARY", labelEn: "Trainer Library", labelHi: "प्रशिक्षक पुस्तकालय" },
    { key: "PROFILE", labelEn: "My Profile", labelHi: "मेरी प्रोफ़ाइल" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {locale === "hi" ? "स्वीकृत प्रशिक्षु" : "APPROVED TRAINEE"} •{" "}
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
              {enrolledCourses.length}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "नामांकित" : "Enrolled"}
            </div>
          </div>
          <div className="rounded-xl bg-amber-50 px-4 py-2.5">
            <div className="text-lg font-bold text-amber-800">
              {competencyProfile.baselineScore !== null
                ? `${competencyProfile.baselineScore}%`
                : "—"}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "आधारभूत स्कोर" : "Baseline"}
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

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              activeTab === tab.key
                ? "bg-[#0c2d57] text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {locale === "hi" ? tab.labelHi : tab.labelEn}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW, COMPETENCY GAPS & PERSONALIZED LEARNING PATH */}
      {activeTab === "OVERVIEW" && (
        <div className="space-y-6">
          {earnedCertificates.length > 0 && (
            <div className="bg-white rounded-2xl border border-emerald-200 p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-emerald-800">
                <Award className="w-5 h-5" />
                <h3 className="font-bold text-base">
                  {locale === "hi"
                    ? "अर्जित सत्यापित प्रमाणपत्र (PDF / QR)"
                    : "Earned Verifiable Certificates (PDF / QR)"}
                </h3>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {earnedCertificates.map((cert) => (
                  <div
                    key={cert.certificateCode}
                    className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-mono font-bold text-emerald-800">
                        {cert.certificateCode} • {cert.scorePct}%
                      </div>
                      <div className="font-semibold text-sm text-slate-900 mt-0.5">
                        {cert.courseCode}:{" "}
                        {locale === "hi" ? cert.courseTitleHi : cert.courseTitle}
                      </div>
                    </div>
                    <Link
                      href={`/certificates/${cert.certificateCode}`}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shrink-0 text-center"
                    >
                      {locale === "hi" ? "PDF / QR खोलें" : "View PDF / QR"}
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Baseline Quiz Callout */}
          <div className="bg-gradient-to-r from-[#0c2d57] to-[#1a5296] text-white rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Compass className="w-4 h-4" />
                <span>
                  {locale === "hi"
                    ? "भूमिका-आधारित दक्षता निदान"
                    : "ROLE-BASED COMPETENCY DIAGNOSTIC"}
                </span>
              </div>
              <h2 className="text-xl font-bold">
                {competencyProfile.hasBaseline
                  ? locale === "hi"
                    ? `दक्षता आधारभूत पूर्ण (${competencyProfile.baselineScore}%)`
                    : `Competency Baseline Completed (${competencyProfile.baselineScore}%)`
                  : locale === "hi"
                  ? "अपना IMD दक्षता आधारभूत मूल्यांकन शुरू करें"
                  : "Take Your IMD Competency Baseline Quiz"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 max-w-2xl">
                {locale === "hi"
                  ? "डॉप्लर रडार, चक्रवात, NWP, कृषि मौसम और उपग्रह क्षेत्रों में कौशल अंतर की पहचान करें और स्वचालित पाठ्यक्रम अनुशंसाएं प्राप्त करें।"
                  : "Diagnose skill gaps across Doppler Radar, Cyclones, NWP, Agrometeorology, and INSAT Satellite domains to unlock your personalized learning path."}
              </p>
            </div>
            {baselineAssessmentId && (
              <Link
                href={`/assessments/${baselineAssessmentId}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white font-semibold text-sm shrink-0 shadow"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {competencyProfile.hasBaseline
                    ? locale === "hi"
                      ? "पुनः प्रयास / समीक्षा करें"
                      : "Review / Retake Baseline"
                    : locale === "hi"
                    ? "आधारभूत क्विज़ शुरू करें"
                    : "Start Baseline Quiz"}
                </span>
              </Link>
            )}
          </div>

          {/* Competency Gap Matrix */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="font-bold text-base text-[#0c2d57] mb-4">
              {locale === "hi"
                ? "आईएमडी दक्षता एवं कौशल अंतर मैट्रिक्स"
                : "IMD Competency Proficiency & Skill-Gap Matrix"}
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {competencyProfile.competencies.map((comp) => (
                <div
                  key={comp.id}
                  className="rounded-xl border border-slate-200 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#154c8a]">
                      {comp.code}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        comp.status === "ON_TRACK"
                          ? "bg-emerald-50 text-emerald-700"
                          : comp.status === "CRITICAL_GAP"
                          ? "bg-red-50 text-red-700"
                          : comp.status === "NEEDS_FOCUS"
                          ? "bg-amber-50 text-amber-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {formatEnumLabel(comp.status, locale)}
                    </span>
                  </div>
                  <div className="font-bold text-sm text-slate-900">
                    {locale === "hi" ? comp.titleHi : comp.title}
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${
                        comp.status === "ON_TRACK"
                          ? "bg-emerald-600"
                          : comp.status === "CRITICAL_GAP"
                          ? "bg-red-500"
                          : "bg-amber-500"
                      }`}
                      style={{ width: `${comp.currentScore ?? 0}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>
                      {locale === "hi" ? "वर्तमान:" : "Current:"}{" "}
                      <strong>
                        {comp.currentScore !== null
                          ? `${comp.currentScore}%`
                          : "—"}
                      </strong>
                    </span>
                    <span>
                      {locale === "hi" ? "लक्ष्य:" : "Target:"}{" "}
                      <strong>{comp.targetScore}%</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Personalized Learning Path Recommendations */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="font-bold text-base text-[#0c2d57] mb-4">
              {locale === "hi"
                ? "अनुशंसित व्यक्तिगत अध्ययन पथ"
                : "Auto-Recommended Personalized Learning Path"}
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              {competencyProfile.recommendations.map((rec) => {
                const liveCourse = courses.find((c) => c.id === rec.id);
                const isEnrolled = Boolean(liveCourse?.enrollment);
                return (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0c2d57] text-xs font-bold">
                          {rec.code}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            rec.priority === "HIGH"
                              ? "bg-red-100 text-red-800"
                              : rec.priority === "MEDIUM"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {rec.priority} PRIORITY
                        </span>
                      </div>
                      <div className="font-bold text-sm text-slate-900">
                        {locale === "hi" ? rec.titleHi : rec.title}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        {locale === "hi" ? rec.reasonHi : rec.reasonEn}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <span className="text-xs text-slate-500">
                        {rec.durationHours}h • {rec.level}
                      </span>
                      {isEnrolled ? (
                        <Link
                          href={`/courses/${rec.id}`}
                          className="px-3.5 py-1.5 rounded-lg bg-[#0c2d57] text-white text-xs font-semibold hover:bg-[#133e75]"
                        >
                          {locale === "hi"
                            ? `खोलें (${liveCourse?.enrollment?.progressPct ?? 0}%)`
                            : `Continue (${liveCourse?.enrollment?.progressPct ?? 0}%)`}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled={enrollingId === rec.id}
                          onClick={() => handleEnroll(rec.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#ea580c] text-white text-xs font-semibold hover:bg-[#c2410c] cursor-pointer disabled:opacity-50"
                        >
                          {locale === "hi" ? "नामांकन करें" : "1-Click Enroll"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: IMD COURSE CATALOG */}
      {activeTab === "CATALOG" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  locale === "hi"
                    ? "पाठ्यक्रम या कोड खोजें..."
                    : "Search IMD courses or code..."
                }
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:border-[#0c2d57] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSubjectFilter("ALL")}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  subjectFilter === "ALL"
                    ? "bg-[#0c2d57] text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {locale === "hi" ? "सभी विषय" : "All Subjects"}
              </button>
              {subjects.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubjectFilter(subj)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                    subjectFilter === subj
                      ? "bg-[#0c2d57] text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCatalog.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded bg-blue-50 text-[#0c2d57] text-xs font-bold">
                      {c.code}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      {c.trainerRating.toFixed(1)}
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-slate-900">
                    {locale === "hi" ? c.titleHi : c.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 line-clamp-3">
                    {locale === "hi" ? c.descriptionHi : c.description}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="text-xs text-slate-500 flex items-center justify-between">
                    <span>
                      {locale === "hi" && c.trainerNameHi
                        ? c.trainerNameHi
                        : c.trainerName}
                    </span>
                    <span>
                      {c.moduleCount} {locale === "hi" ? "मॉड्यूल" : "modules"} •{" "}
                      {c.durationHours}h
                    </span>
                  </div>

                  {c.enrollment ? (
                    <div className="space-y-2">
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#15803d]"
                          style={{ width: `${c.enrollment.progressPct}%` }}
                        />
                      </div>
                      <Link
                        href={`/courses/${c.id}`}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0c2d57] hover:bg-[#133e75] text-white text-xs font-semibold"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>
                          {locale === "hi"
                            ? `पाठ्यक्रम खोलें (${c.enrollment.progressPct}%)`
                            : `Open Course (${c.enrollment.progressPct}%)`}
                        </span>
                      </Link>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={enrollingId === c.id}
                        onClick={() => handleEnroll(c.id)}
                        className="flex-1 px-4 py-2 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {locale === "hi" ? "नामांकन करें" : "Enroll Now"}
                      </button>
                      <Link
                        href={`/courses/${c.id}`}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {locale === "hi" ? "विवरण" : "Preview"}
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: TIMED MCQ ASSESSMENTS */}
      {activeTab === "ASSESSMENTS" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-[#0c2d57]">
            <ClipboardCheck className="w-5 h-5 text-[#ea580c]" />
            <h2 className="font-bold text-base">
              {locale === "hi"
                ? "विषय-वार समयबद्ध MCQ मूल्यांकन"
                : "Subject-Wise MCQ Assessments & Deadlines"}
            </h2>
          </div>

          <div className="space-y-3">
            {assessments.map((a) => (
              <div
                key={a.id}
                className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {a.isBaseline && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[11px] font-bold">
                        BASELINE
                      </span>
                    )}
                    {a.courseCode && (
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0c2d57] text-[11px] font-bold">
                        {a.courseCode}
                      </span>
                    )}
                    <span className="font-bold text-sm text-slate-900">
                      {locale === "hi" ? a.titleHi : a.title}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-3">
                    <span>{a.questionCount} MCQs</span>
                    <span>{a.durationMin} min</span>
                    <span>Pass ≥ {a.passingScore}%</span>
                    {a.deadline && (
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          a.isExpired ? "text-red-700" : "text-[#ea580c]"
                        }`}
                      >
                        <CalendarClock className="w-3.5 h-3.5" />
                        {new Date(a.deadline).toLocaleString(
                          locale === "hi" ? "hi-IN" : "en-IN",
                          { day: "2-digit", month: "short", year: "numeric" }
                        )}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {a.lastScore !== null && (
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        a.lastPassed
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {a.lastScore}% ({a.lastPassed ? "PASS" : "RETRY"})
                    </span>
                  )}
                  <Link
                    href={`/assessments/${a.id}`}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ${
                      a.isExpired && a.lastScore === null
                        ? "bg-slate-200 text-slate-700"
                        : "bg-[#0c2d57] hover:bg-[#133e75] text-white"
                    }`}
                  >
                    {a.isExpired && a.lastScore === null ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>{locale === "hi" ? "समाप्त (लॉक्ड)" : "Expired / Locked"}</span>
                      </>
                    ) : (
                      <span>
                        {a.lastScore !== null
                          ? locale === "hi"
                            ? "समीक्षा करें"
                            : "Review / Retake"
                          : locale === "hi"
                          ? "परीक्षा दें"
                          : "Attempt Quiz"}
                      </span>
                    )}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SHARED TRAINER LIBRARY */}
      {activeTab === "LIBRARY" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[#0c2d57]">
              <FolderKanban className="w-5 h-5 text-[#ea580c]" />
              <h2 className="font-bold text-sm sm:text-base">
                {locale === "hi"
                  ? "साझा प्रशिक्षक पुस्तकालय (वीडियो, PPT, PDF)"
                  : "Shared Trainer Library (Lectures, PPTs, PDFs)"}
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={libSubject}
                onChange={(e) => setLibSubject(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs bg-white"
              >
                <option value="ALL">All Subjects</option>
                {libSubjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={libType}
                onChange={(e) => setLibType(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs bg-white"
              >
                <option value="ALL">
                  {locale === "hi" ? "सभी प्रारूप" : "All Formats"}
                </option>
                <option value="VIDEO">{formatEnumLabel("VIDEO", locale)}</option>
                <option value="PPT">{formatEnumLabel("PPT", locale)}</option>
                <option value="PDF">{formatEnumLabel("PDF", locale)}</option>
                <option value="STUDY_MATERIAL">
                  {formatEnumLabel("STUDY_MATERIAL", locale)}
                </option>
              </select>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLibrary.map((res) => (
              <div
                key={res.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-blue-50 text-[#0c2d57] text-[11px] font-bold">
                      {res.resourceType === "VIDEO" ? (
                        <Video className="w-3.5 h-3.5 text-[#ea580c]" />
                      ) : (
                        <FileText className="w-3.5 h-3.5" />
                      )}
                      {formatEnumLabel(res.resourceType, locale)}
                    </span>
                    {res.courseCode && (
                      <span className="text-[11px] font-semibold text-slate-500">
                        {res.courseCode}
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">
                    {locale === "hi" ? res.titleHi : res.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    {locale === "hi" ? res.descriptionHi : res.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500 truncate">
                    {locale === "hi" && res.trainerNameHi
                      ? res.trainerNameHi
                      : res.trainerName}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewResource(res)}
                      className="inline-flex items-center gap-1 font-semibold text-[#ea580c] hover:underline cursor-pointer"
                    >
                      <span>{locale === "hi" ? "खोलें" : "Open"}</span>
                    </button>
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      title={
                        locale === "hi" ? "नए टैब में खोलें" : "Open in new tab"
                      }
                      className="text-slate-400 hover:text-[#0c2d57]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: TRAINEE PROFILE EDITOR */}
      {activeTab === "PROFILE" && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 max-w-3xl"
        >
          <div className="flex items-center gap-2 text-[#0c2d57]">
            <GraduationCap className="w-5 h-5 text-[#ea580c]" />
            <h2 className="font-bold text-lg">
              {locale === "hi"
                ? "प्रशिक्षु प्रोफ़ाइल एवं प्रमाणपत्र संपादक"
                : "Trainee Profile & Credentials Editor"}
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                {locale === "hi" ? "योग्यता" : "Qualifications"}
              </label>
              <input
                type="text"
                value={qualifications}
                onChange={(e) => setQualifications(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                {locale === "hi" ? "कार्य अनुभव" : "Work Experience"}
              </label>
              <input
                type="text"
                value={workExperience}
                onChange={(e) => setWorkExperience(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              {locale === "hi" ? "विषय रुचियां" : "Subject Interests"}
            </label>
            <input
              type="text"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              {locale === "hi" ? "कौशल" : "Technical & Meteorological Skills"}
            </label>
            <input
              type="text"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase text-slate-600">
              {locale === "hi"
                ? "प्रमाणपत्र / पूर्व प्रशिक्षण अभिलेख"
                : "Certificates & Uploaded Credentials"}
            </label>

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newCert}
                onChange={(e) => setNewCert(e.target.value)}
                placeholder={
                  locale === "hi"
                    ? "नया प्रमाणपत्र जोड़ें..."
                    : "e.g., WMO Radar Certification 2025"
                }
                className="flex-1 min-w-[200px] rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  if (newCert.trim()) {
                    setCertificates((prev) => [...prev, newCert.trim()]);
                    setNewCert("");
                  }
                }}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>

              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-[#0c2d57] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploadingCert
                    ? "Uploading..."
                    : locale === "hi"
                    ? "फ़ाइल अपलोड करें"
                    : "Upload PDF/Image"}
                </span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={handleCertUpload}
                  className="hidden"
                />
              </label>
            </div>

            {certificates.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {certificates.map((cert, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-1.5 text-slate-800 truncate">
                      <Award className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span className="truncate">{cert}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCertificates((prev) =>
                          prev.filter((_, idx) => idx !== i)
                        )
                      }
                      className="text-red-600 hover:text-red-800 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {profileMsg && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-semibold text-emerald-800">
              {profileMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2.5 rounded-xl bg-[#0c2d57] hover:bg-[#133e75] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {savingProfile
              ? locale === "hi"
                ? "सहेजा जा रहा है..."
                : "Saving..."
              : locale === "hi"
              ? "प्रोफ़ाइल सहेजें"
              : "Save Profile"}
          </button>
        </form>
      )}
      <ResourceViewerModal
        resource={previewResource}
        locale={locale}
        onClose={() => setPreviewResource(null)}
      />
    </div>
  );
}
