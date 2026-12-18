"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Lock,
  MessageSquarePlus,
  PlayCircle,
  Star,
  Video,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import {
  ResourceViewerModal,
  getVideoEmbedInfo,
  type ViewerResourceItem,
} from "./ResourceViewerModal";
import { formatEnumLabel } from "@/lib/format";

interface ModuleItem {
  id: string;
  orderIndex: number;
  title: string;
  titleHi: string;
  contentType: string;
  contentUrl: string | null;
  body: string;
  bodyHi: string;
  durationMin: number;
}

interface FeedbackItem {
  id: string;
  rating: number;
  comment: string;
  authorName: string;
  authorNameHi: string | null;
  authorCadre: string;
  createdAt: string;
}

export function CourseViewerClient({
  userRole,
  course,
  initialEnrollment,
  initialCertificate,
}: {
  userRole: "TRAINEE" | "TRAINER" | "ADMIN";
  course: {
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
    trainerDepartment: string;
    trainerRating: number;
    competencyTitle: string | null;
    competencyTitleHi: string | null;
    modules: ModuleItem[];
    libraryResources: Array<{
      id: string;
      title: string;
      titleHi: string;
      resourceType: string;
      url: string;
      description: string;
      descriptionHi: string;
      fileSizeLabel: string | null;
    }>;
    assessments: Array<{
      id: string;
      title: string;
      titleHi: string;
      passingScore: number;
      durationMin: number;
      deadline: string | null;
      isExpired: boolean;
      questionCount: number;
      lastScore: number | null;
      lastPassed: boolean | null;
    }>;
    feedbacks: FeedbackItem[];
  };
  initialEnrollment: {
    id: string;
    status: string;
    progressPct: number;
    completedModuleIds: string[];
  } | null;
  initialCertificate: {
    certificateCode: string;
    scorePct: number;
    issuedAt: string;
  } | null;
}) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [enrollment, setEnrollment] = useState(initialEnrollment);
  const [certificate, setCertificate] = useState(initialCertificate);
  const [activeModuleId, setActiveModuleId] = useState(
    course.modules[0]?.id ?? ""
  );
  const [busy, setBusy] = useState(false);
  const [togglingModuleId, setTogglingModuleId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [previewResource, setPreviewResource] =
    useState<ViewerResourceItem | null>(null);

  // Feedback form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>(course.feedbacks);
  const [trainerRating, setTrainerRating] = useState(course.trainerRating);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [submittingFb, setSubmittingFb] = useState(false);

  const activeModule =
    course.modules.find((m) => m.id === activeModuleId) ?? course.modules[0];

  const handleEnroll = async () => {
    setBusy(true);
    setActionError(null);
    try {
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: course.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionError(
          data.error ||
            (locale === "hi"
              ? "नामांकन विफल रहा। कृपया पुनः प्रयास करें।"
              : "Failed to enroll in course. Please try again.")
        );
        return;
      }
      setEnrollment({
        id: data.enrollment.id,
        status: data.enrollment.status,
        progressPct: data.enrollment.progressPct,
        completedModuleIds: [],
      });
      router.refresh();
    } catch {
      setActionError(
        locale === "hi"
          ? "नेटवर्क त्रुटि: नामांकन सहेजा नहीं जा सका।"
          : "Network error while enrolling in course."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleToggleModule = async (moduleId: string) => {
    if (!enrollment || togglingModuleId) return;
    setTogglingModuleId(moduleId);
    setActionError(null);
    try {
      const res = await fetch("/api/enrollments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: course.id, toggleModuleId: moduleId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionError(
          data.error ||
            (locale === "hi"
              ? "मॉड्यूल प्रगति सहेजी नहीं जा सकी।"
              : "Failed to save module completion.")
        );
        return;
      }
      setEnrollment({
        id: data.enrollment.id,
        status: data.enrollment.status,
        progressPct: data.enrollment.progressPct,
        completedModuleIds: Array.isArray(data.completedModuleIds)
          ? data.completedModuleIds
          : [],
      });
      if (data.certificate) {
        setCertificate({
          certificateCode: data.certificate.certificateCode,
          scorePct: data.certificate.scorePct,
          issuedAt: data.certificate.issuedAt,
        });
      }
      router.refresh();
    } catch {
      setActionError(
        locale === "hi"
          ? "नेटवर्क त्रुटि: प्रगति अपडेट नहीं हो सकी।"
          : "Network error while updating module progress."
      );
    } finally {
      setTogglingModuleId(null);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg(null);
    setSubmittingFb(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: course.id,
          rating,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedbackMsg(data.error || "Could not submit feedback.");
        return;
      }
      setFeedbacks((prev) => [
        {
          id: data.feedback.id,
          rating: data.feedback.rating,
          comment: data.feedback.comment,
          authorName: data.feedback.user.name,
          authorNameHi: data.feedback.user.nameHi,
          authorCadre: data.feedback.user.cadre,
          createdAt: data.feedback.createdAt,
        },
        ...prev,
      ]);
      setTrainerRating(data.updatedTrainerRating);
      setComment("");
      setFeedbackMsg(
        locale === "hi"
          ? "प्रतिक्रिया सहेजी गई और प्रशिक्षक रेटिंग अपडेट हुई।"
          : "Feedback saved & trainer rating updated."
      );
    } finally {
      setSubmittingFb(false);
    }
  };

  const backHref =
    userRole === "ADMIN"
      ? "/admin"
      : userRole === "TRAINER"
      ? "/trainer"
      : "/trainee";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0c2d57] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{locale === "hi" ? "कार्यक्षेत्र पर वापस जाएं" : "Back to Workspace"}</span>
      </Link>

      {/* Course Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded bg-blue-50 text-[#0c2d57] text-xs font-bold">
              {course.code}
            </span>
            <span className="px-2.5 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium">
              {locale === "hi" ? course.subjectHi : course.subject}
            </span>
            {course.competencyTitle && (
              <span className="px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-800 text-xs font-semibold">
                {locale === "hi" ? course.competencyTitleHi : course.competencyTitle}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-[#0c2d57]">
            {locale === "hi" ? course.titleHi : course.title}
          </h1>
          <p className="text-sm text-slate-600">
            {locale === "hi" ? course.descriptionHi : course.description}
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
            <span>
              {locale === "hi" ? "संकाय:" : "Faculty:"}{" "}
              <strong className="text-slate-800">
                {locale === "hi" && course.trainerNameHi
                  ? course.trainerNameHi
                  : course.trainerName}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              {trainerRating.toFixed(1)}
            </span>
            <span>
              {course.level} • {course.durationHours}h
            </span>
          </div>
        </div>

        {userRole === "TRAINEE" && (
          <div className="shrink-0 min-w-[220px]">
            {enrollment ? (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <div className="flex items-center justify-between text-xs font-bold text-[#0c2d57]">
                  <span>{locale === "hi" ? "अध्ययन प्रगति" : "Course Progress"}</span>
                  <span>{enrollment.progressPct}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-200 rounded-full mt-2 overflow-hidden">
                  <div
                    className="h-full bg-[#15803d] transition-all"
                    style={{ width: `${enrollment.progressPct}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500 mt-1.5">
                  {enrollment.completedModuleIds.length}/{course.modules.length}{" "}
                  {locale === "hi" ? "मॉड्यूल पूर्ण" : "modules completed"}
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={handleEnroll}
                className="w-full px-5 py-3 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white font-semibold text-sm shadow-sm cursor-pointer disabled:opacity-50"
              >
                {locale === "hi" ? "1-क्लिक में नामांकन करें" : "Enroll in Course"}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Error Toast */}
      {actionError && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium text-red-800">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            {locale === "hi" ? "बंद करें" : "Dismiss"}
          </button>
        </div>
      )}

      {/* Main Layout: Module Sidebar + Active Module Player */}
      {certificate && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-400 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Award className="w-7 h-7 text-emerald-700 shrink-0" />
            <div>
              <div className="font-bold text-sm text-emerald-950">
                {locale === "hi"
                  ? "बधाई हो! आपका सत्यापित MoES/IMD प्रमाणपत्र जारी हो गया है"
                  : "Certificate Issued! Closed-Loop Completion Verified"}
              </div>
              <div className="text-xs text-emerald-800 font-mono">
                {certificate.certificateCode} • Score {certificate.scorePct}%
              </div>
            </div>
          </div>
          <Link
            href={`/certificates/${certificate.certificateCode}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shrink-0"
          >
            <Award className="w-4 h-4" />
            <span>
              {locale === "hi"
                ? "PDF / QR प्रमाणपत्र देखें"
                : "View / Download PDF Certificate"}
            </span>
          </Link>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-5">
          {/* Modules List */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center gap-2 text-[#0c2d57] mb-3">
              <BookOpen className="w-4 h-4 text-[#ea580c]" />
              <h2 className="font-bold text-sm">
                {locale === "hi" ? "पाठ्यक्रम मॉड्यूल" : "Course Modules"}
              </h2>
            </div>

            <div className="space-y-2">
              {course.modules.map((mod) => {
                const isDone = enrollment?.completedModuleIds.includes(mod.id);
                const isSelected = activeModule?.id === mod.id;
                return (
                  <div
                    key={mod.id}
                    className={`rounded-xl border p-3 transition flex items-start gap-2.5 ${
                      isSelected
                        ? "border-[#0c2d57] bg-blue-50/60"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {enrollment && (
                      <button
                        type="button"
                        disabled={togglingModuleId === mod.id}
                        onClick={() => handleToggleModule(mod.id)}
                        title={
                          isDone ? "Mark incomplete" : "Mark module complete"
                        }
                        className="mt-0.5 text-[#15803d] cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setActiveModuleId(mod.id)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="text-[11px] font-bold text-[#154c8a]">
                        M{mod.orderIndex} • {formatEnumLabel(mod.contentType, locale)} • {mod.durationMin}m
                      </div>
                      <div className="font-semibold text-xs text-slate-900 mt-0.5">
                        {locale === "hi" ? mod.titleHi : mod.title}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Linked Assessments */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center gap-2 text-[#0c2d57] mb-3">
              <ClipboardCheck className="w-4 h-4 text-[#ea580c]" />
              <h2 className="font-bold text-sm">
                {locale === "hi" ? "विषय-वार परीक्षा" : "Course Assessments"}
              </h2>
            </div>
            {course.assessments.length === 0 ? (
              <p className="text-xs text-slate-500">
                {locale === "hi" ? "कोई परीक्षा संलग्न नहीं।" : "No assessments linked."}
              </p>
            ) : (
              <div className="space-y-2.5">
                {course.assessments.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2"
                  >
                    <div className="font-semibold text-xs text-slate-900">
                      {locale === "hi" ? a.titleHi : a.title}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {a.questionCount} MCQs • {a.durationMin}m • Pass {a.passingScore}%
                      </span>
                      {a.deadline && (
                        <span className="inline-flex items-center gap-1 text-[#ea580c] font-semibold">
                          <CalendarClock className="w-3 h-3" />
                          {new Date(a.deadline).toLocaleDateString(
                            locale === "hi" ? "hi-IN" : "en-IN",
                            { day: "2-digit", month: "short" }
                          )}
                        </span>
                      )}
                    </div>
                    {a.lastScore !== null && (
                      <div className="text-xs font-bold text-emerald-700">
                        {locale === "hi" ? "पिछला स्कोर:" : "Last Score:"} {a.lastScore}%{" "}
                        ({a.lastPassed ? "PASS" : "RETRY"})
                      </div>
                    )}
                    <Link
                      href={`/assessments/${a.id}`}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        a.isExpired
                          ? "bg-slate-200 text-slate-700"
                          : "bg-[#0c2d57] text-white hover:bg-[#133e75]"
                      }`}
                    >
                      {a.isExpired ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>{locale === "hi" ? "समय समाप्त (लॉक्ड)" : "Expired — View Status"}</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>{locale === "hi" ? "परीक्षा खोलें" : "Open Quiz"}</span>
                        </>
                      )}
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Active Module Content & Feedback */}
        <div className="lg:col-span-8 space-y-6">
          {activeModule && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <span className="text-xs font-bold text-[#ea580c]">
                    MODULE {activeModule.orderIndex} • {formatEnumLabel(activeModule.contentType, locale)}
                  </span>
                  <h2 className="text-xl font-bold text-[#0c2d57] mt-0.5">
                    {locale === "hi" ? activeModule.titleHi : activeModule.title}
                  </h2>
                </div>
                {userRole === "TRAINEE" && (
                  enrollment ? (
                    <button
                      type="button"
                      disabled={togglingModuleId === activeModule.id}
                      onClick={() => handleToggleModule(activeModule.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                        enrollment.completedModuleIds.includes(activeModule.id)
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-[#15803d] text-white hover:bg-emerald-700"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {togglingModuleId === activeModule.id
                          ? locale === "hi"
                            ? "सहेजा जा रहा है..."
                            : "Saving..."
                          : enrollment.completedModuleIds.includes(activeModule.id)
                          ? locale === "hi"
                            ? "पूर्ण चिह्नित"
                            : "Completed"
                          : locale === "hi"
                          ? "मॉड्यूल पूर्ण करें"
                          : "Mark Complete"}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleEnroll}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#ea580c] hover:bg-[#c2410c] text-white cursor-pointer disabled:opacity-50"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>
                        {busy
                          ? locale === "hi"
                            ? "नामांकन हो रहा है..."
                            : "Enrolling..."
                          : locale === "hi"
                          ? "मॉड्यूल पूर्णता ट्रैक करने के लिए पहले नामांकन करें"
                          : "Enroll first to track module completion"}
                      </span>
                    </button>
                  )
                )}
              </div>

              {activeModule.contentUrl &&
                activeModule.contentType === "VIDEO" && (() => {
                  const videoInfo = getVideoEmbedInfo(activeModule.contentUrl);
                  return (
                    <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
                      {videoInfo.kind === "HTML5" ? (
                        <video
                          controls
                          playsInline
                          src={videoInfo.src}
                          className="w-full h-full"
                        />
                      ) : (
                        <iframe
                          src={videoInfo.src}
                          title={activeModule.title}
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      )}
                    </div>
                  );
                })()}

              <div className="prose prose-slate max-w-none text-sm leading-relaxed text-slate-700">
                <p>{locale === "hi" ? activeModule.bodyHi : activeModule.body}</p>
              </div>

              {activeModule.contentUrl &&
                activeModule.contentType !== "VIDEO" && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewResource({
                        title: activeModule.title,
                        titleHi: activeModule.titleHi,
                        resourceType: activeModule.contentType,
                        url: activeModule.contentUrl!,
                        description: activeModule.body,
                        descriptionHi: activeModule.bodyHi,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-50 text-[#0c2d57] text-xs font-semibold hover:bg-blue-100 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>
                      {locale === "hi"
                        ? "संलग्न सामग्री / स्लाइड खोलें"
                        : "Open Attached Reference / Deck"}
                    </span>
                  </button>
                )}
            </div>
          )}

          {/* Course Library Materials */}
          {course.libraryResources.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="font-bold text-base text-[#0c2d57] mb-3">
                {locale === "hi"
                  ? "प्रशिक्षक पुस्तकालय संसाधन"
                  : "Linked Trainer Library Materials"}
              </h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {course.libraryResources.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => setPreviewResource(res)}
                    className="text-left rounded-xl bg-slate-50 border border-slate-200 p-4 hover:border-[#0c2d57] transition flex items-start gap-3 cursor-pointer"
                  >
                    {res.resourceType === "VIDEO" ? (
                      <Video className="w-4 h-4 text-[#ea580c] shrink-0 mt-0.5" />
                    ) : (
                      <FileText className="w-4 h-4 text-[#0c2d57] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#154c8a]">
                        {formatEnumLabel(res.resourceType, locale)}{" "}
                        {res.fileSizeLabel ? `• ${res.fileSizeLabel}` : ""}
                      </div>
                      <div className="font-semibold text-xs text-slate-900 mt-0.5">
                        {locale === "hi" ? res.titleHi : res.title}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                        {locale === "hi" ? res.descriptionHi : res.description}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Course & Trainer Feedback */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2 text-[#0c2d57]">
              <MessageSquarePlus className="w-5 h-5 text-[#ea580c]" />
              <h3 className="font-bold text-base">
                {locale === "hi"
                  ? "पाठ्यक्रम एवं सामग्री प्रतिक्रिया"
                  : "Course & Content Feedback"}
              </h3>
            </div>

            {userRole === "TRAINEE" && enrollment && (
              <form
                onSubmit={handleFeedbackSubmit}
                className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-semibold text-slate-700">
                    {locale === "hi" ? "रेटिंग चुनें:" : "Your Rating:"}
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1 cursor-pointer"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= rating
                              ? "fill-amber-400 text-amber-500"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  required
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={
                    locale === "hi"
                      ? "इस पाठ्यक्रम और प्रशिक्षण सामग्री पर अपनी समीक्षा लिखें..."
                      : "Share feedback on course clarity, SOPs, and trainer materials..."
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-[#0c2d57] focus:outline-none"
                />

                {feedbackMsg && (
                  <div className="text-xs font-semibold text-emerald-700">
                    {feedbackMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingFb}
                  className="px-4 py-2 rounded-lg bg-[#0c2d57] hover:bg-[#133e75] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {submittingFb
                    ? locale === "hi"
                      ? "सहेजा जा रहा है..."
                      : "Submitting..."
                    : locale === "hi"
                    ? "प्रतिक्रिया सबमिट करें"
                    : "Submit Feedback"}
                </button>
              </form>
            )}

            <div className="space-y-3">
              {feedbacks.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {locale === "hi"
                    ? "अभी तक कोई प्रतिक्रिया नहीं है।"
                    : "No trainee feedback submitted yet."}
                </p>
              ) : (
                feedbacks.map((fb) => (
                  <div
                    key={fb.id}
                    className="rounded-xl border border-slate-200 p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">
                        {locale === "hi" && fb.authorNameHi
                          ? fb.authorNameHi
                          : fb.authorName}{" "}
                        <span className="text-slate-400 font-normal">
                          • {fb.authorCadre}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        {fb.rating}/5
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">{fb.comment}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
      <ResourceViewerModal
        resource={previewResource}
        locale={locale}
        onClose={() => setPreviewResource(null)}
      />
    </div>
  );
}
