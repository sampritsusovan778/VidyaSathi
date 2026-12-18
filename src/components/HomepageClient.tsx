"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Award,
  Bell,
  BookOpen,
  BookOpenCheck,
  Clock,
  Compass,
  FileText,
  GraduationCap,
  Layers,
  Megaphone,
  QrCode,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import type { HeaderUser } from "./PortalHeader";

export interface NoticeItem {
  id: string;
  category: "NOTIFICATION" | "ANNOUNCEMENT" | "ACHIEVEMENT" | "NEW_CONTENT";
  title: string;
  titleHi: string;
  summary: string;
  summaryHi: string;
  badge: string;
  badgeHi: string;
  linkUrl?: string | null;
  isPinned: boolean;
  publishedAt: string;
}

export interface FeaturedCourseItem {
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
  competencyTitle: string | null;
  competencyTitleHi: string | null;
  moduleCount: number;
}

export function HomepageClient({
  user,
  notices,
  courses,
  stats,
}: {
  user: HeaderUser | null;
  notices: NoticeItem[];
  courses: FeaturedCourseItem[];
  stats: {
    courses: number;
    competencies: number;
    trainers: number;
    resources: number;
  };
}) {
  const { locale, t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  const filteredNotices =
    selectedCategory === "ALL"
      ? notices
      : notices.filter((n) => n.category === selectedCategory);

  const workspaceHref = user
    ? user.approvalStatus !== "APPROVED"
      ? "/pending-approval"
      : user.role === "ADMIN"
      ? "/admin"
      : user.role === "TRAINER"
      ? "/trainer"
      : "/trainee"
    : "/login";

  const categoryIcon = (cat: NoticeItem["category"]) => {
    switch (cat) {
      case "ANNOUNCEMENT":
        return <Megaphone className="w-4 h-4 text-blue-700" />;
      case "NOTIFICATION":
        return <Bell className="w-4 h-4 text-amber-700" />;
      case "ACHIEVEMENT":
        return <Award className="w-4 h-4 text-emerald-700" />;
      case "NEW_CONTENT":
        return <Sparkles className="w-4 h-4 text-purple-700" />;
    }
  };

  const categoryBadgeColor = (cat: NoticeItem["category"]) => {
    switch (cat) {
      case "ANNOUNCEMENT":
        return "bg-blue-50 text-blue-800 border-blue-200";
      case "NOTIFICATION":
        return "bg-amber-50 text-amber-800 border-amber-200";
      case "ACHIEVEMENT":
        return "bg-emerald-50 text-emerald-800 border-emerald-200";
      case "NEW_CONTENT":
        return "bg-purple-50 text-purple-800 border-purple-200";
    }
  };

  return (
    <div>
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-[#0c2d57] via-[#133e75] to-[#1a5296] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-amber-200 text-xs font-semibold">
                <Compass className="w-3.5 h-3.5" />
                <span>{t.heroTag}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
                {t.heroTitle}
              </h1>
              <p className="text-slate-200 text-base sm:text-lg max-w-2xl leading-relaxed">
                {t.heroDesc}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                {user ? (
                  <Link
                    href={workspaceHref}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white font-semibold text-sm shadow-md transition"
                  >
                    <GraduationCap className="w-4 h-4" />
                    <span>{t.ctaOpenWorkspace}</span>
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white font-semibold text-sm shadow-md transition"
                    >
                      <span>{t.ctaLogin}</span>
                    </Link>
                    <Link
                      href="/signup"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/30 text-white font-semibold text-sm transition"
                    >
                      <span>{t.ctaSignup}</span>
                    </Link>
                  </>
                )}
              </div>

              {!user && (
                <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-300 font-medium mr-1">
                    {locale === "hi" ? "सीधा पोर्टल प्रवेश:" : "Direct Portals:"}
                  </span>
                  <Link
                    href="/login/trainee"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold transition"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-sky-300" />
                    <span>
                      {locale === "hi" ? "प्रशिक्षु पोर्टल" : "Trainee Portal"}
                    </span>
                  </Link>
                  <Link
                    href="/login/trainer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold transition"
                  >
                    <BookOpenCheck className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      {locale === "hi" ? "प्रशिक्षक पोर्टल" : "Trainer Portal"}
                    </span>
                  </Link>
                  <Link
                    href="/login/admin"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold transition"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                    <span>
                      {locale === "hi" ? "प्रशासक पोर्टल" : "Admin Portal"}
                    </span>
                  </Link>
                </div>
              )}
            </div>

            {/* Live Seeded Metrics Panel */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              <div className="rounded-xl bg-white/10 backdrop-blur border border-white/15 p-4">
                <BookOpen className="w-5 h-5 text-amber-300 mb-2" />
                <div className="text-2xl font-bold">{stats.courses}</div>
                <div className="text-xs text-slate-200">{t.statsCourses}</div>
              </div>
              <div className="rounded-xl bg-white/10 backdrop-blur border border-white/15 p-4">
                <Layers className="w-5 h-5 text-emerald-300 mb-2" />
                <div className="text-2xl font-bold">{stats.competencies}</div>
                <div className="text-xs text-slate-200">
                  {t.statsCompetencies}
                </div>
              </div>
              <div className="rounded-xl bg-white/10 backdrop-blur border border-white/15 p-4">
                <Users className="w-5 h-5 text-sky-300 mb-2" />
                <div className="text-2xl font-bold">{stats.trainers}</div>
                <div className="text-xs text-slate-200">{t.statsTrainers}</div>
              </div>
              <div className="rounded-xl bg-white/10 backdrop-blur border border-white/15 p-4">
                <FileText className="w-5 h-5 text-purple-300 mb-2" />
                <div className="text-2xl font-bold">{stats.resources}</div>
                <div className="text-xs text-slate-200">{t.statsResources}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic MoES & IMD Live Bulletin */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#0c2d57]">
              {t.sectionNoticesTitle}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {t.sectionNoticesSub}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "ALL", label: t.catAll },
              { id: "ANNOUNCEMENT", label: t.catAnnouncement },
              { id: "NOTIFICATION", label: t.catNotification },
              { id: "ACHIEVEMENT", label: t.catAchievement },
              { id: "NEW_CONTENT", label: t.catNewContent },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedCategory(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  selectedCategory === tab.id
                    ? "bg-[#0c2d57] text-white shadow-sm"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotices.map((notice) => (
            <article
              key={notice.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-semibold ${categoryBadgeColor(
                      notice.category
                    )}`}
                  >
                    {categoryIcon(notice.category)}
                    <span>
                      {locale === "hi" ? notice.badgeHi : notice.badge}
                    </span>
                  </span>
                  {notice.isPinned && (
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#ea580c]">
                      {locale === "hi" ? "मुख्य" : "Pinned"}
                    </span>
                  )}
                </div>
                <h3 className="font-bold text-slate-900 text-base leading-snug">
                  {locale === "hi" ? notice.titleHi : notice.title}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {locale === "hi" ? notice.summaryHi : notice.summary}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-400">
                <span>
                  {new Date(notice.publishedAt).toLocaleDateString(
                    locale === "hi" ? "hi-IN" : "en-IN",
                    { day: "2-digit", month: "short", year: "numeric" }
                  )}
                </span>
                {notice.linkUrl &&
                  (notice.linkUrl.startsWith("/") ? (
                    <Link
                      href={notice.linkUrl}
                      className="font-semibold text-[#ea580c] hover:underline"
                    >
                      {locale === "hi" ? "लिंक खोलें →" : "Open Link →"}
                    </Link>
                  ) : (
                    <a
                      href={notice.linkUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-[#ea580c] hover:underline"
                    >
                      {locale === "hi" ? "लिंक खोलें →" : "Open Link →"}
                    </a>
                  ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Featured IMD Training Modules */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-[#0c2d57]">
            {t.sectionCoursesTitle}
          </h2>
          <p className="text-sm text-slate-600 mt-1">{t.sectionCoursesSub}</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course) => (
            <div
              key={course.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="px-2.5 py-0.5 rounded bg-blue-50 text-[#0c2d57] text-xs font-bold">
                    {course.code}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {course.level} • {course.durationHours}h
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 text-base leading-snug">
                  {locale === "hi" ? course.titleHi : course.title}
                </h3>
                <p className="text-sm text-slate-600 mt-2 line-clamp-3">
                  {locale === "hi" ? course.descriptionHi : course.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span className="truncate font-medium">
                  {locale === "hi" && course.trainerNameHi
                    ? course.trainerNameHi
                    : course.trainerName}
                </span>
                <span className="inline-flex items-center gap-1 text-[#154c8a] font-semibold shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                  {course.moduleCount}{" "}
                  {locale === "hi" ? "मॉड्यूल" : "modules"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Closed-Loop Architecture Summary */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <h2 className="text-xl font-bold text-[#0c2d57] mb-5">
            {t.sectionClosedLoopTitle}
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                step: "01",
                icon: <ShieldCheck className="w-5 h-5 text-[#0c2d57]" />,
                titleEn: "Verified Role Onboarding",
                titleHi: "सत्यापित भूमिका ऑनबोर्डिंग",
                descEn:
                  "Trainee, Trainer & Admin signup with Nodal approval gating and instant demo credentials.",
                descHi:
                  "प्रशिक्षु, प्रशिक्षक और प्रशासक पंजीकरण, नोडल अनुमोदन और डेमो एक्सेस।",
              },
              {
                step: "02",
                icon: <TrendingUp className="w-5 h-5 text-[#ea580c]" />,
                titleEn: "Competency Baseline Quiz",
                titleHi: "दक्षता आधारभूत मूल्यांकन",
                descEn:
                  "Diagnose Radar, Cyclone, NWP & Agromet skill gaps and auto-build personalized learning paths.",
                descHi:
                  "रडार, चक्रवात, NWP और कृषि-मौसम कौशल अंतर की पहचान और व्यक्तिगत अध्ययन पथ।",
              },
              {
                step: "03",
                icon: <QrCode className="w-5 h-5 text-[#15803d]" />,
                titleEn: "LMS + Verifiable QR Certs",
                titleHi: "एलएमएस + सत्यापित क्यूआर प्रमाणपत्र",
                descEn:
                  "Complete Trainer-authored modules & timed MCQs to earn DB-backed PDF/QR certificates.",
                descHi:
                  "प्रशिक्षक-निर्मित मॉड्यूल और समयबद्ध परीक्षा उत्तीर्ण कर क्यूआर प्रमाणपत्र प्राप्त करें।",
              },
              {
                step: "04",
                icon: <Layers className="w-5 h-5 text-blue-700" />,
                titleEn: "Live MoES/IMD Heatmap",
                titleHi: "लाइव मंत्रालय/IMD हीटमैप",
                descEn:
                  "Admin Nodal Officers track division compliance & competency shifts in real time.",
                descHi:
                  "नोडल अधिकारी वास्तविक समय में प्रभाग अनुपालन और दक्षता प्रगति देखते हैं।",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl bg-slate-50 border border-slate-200/80 p-4"
              >
                <div className="flex items-center justify-between mb-2">
                  {item.icon}
                  <span className="text-xs font-bold text-slate-400">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-slate-900">
                  {locale === "hi" ? item.titleHi : item.titleEn}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {locale === "hi" ? item.descHi : item.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
