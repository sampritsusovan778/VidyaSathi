"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  FolderKanban,
  Plus,
  Star,
  Trash2,
  Upload,
  UserCog,
  Users,
  Video,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";

type TrainerTab = "LIBRARY" | "ASSESSMENTS" | "COURSES" | "PROFILE";

interface ResourceItem {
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
  trainerId: string;
  trainerName: string;
  trainerNameHi: string | null;
  courseCode: string | null;
}

interface AssessmentItem {
  id: string;
  title: string;
  titleHi: string;
  subject: string;
  subjectHi: string;
  isBaseline: boolean;
  passingScore: number;
  durationMin: number;
  deadline: string | null;
  isExpired: boolean;
  questionCount: number;
  submissionCount: number;
  courseCode: string | null;
}

interface MonitoringRow {
  userId: string;
  name: string;
  nameHi: string | null;
  email: string;
  department: string;
  cadre: string;
  status: string;
  scorePct: number | null;
  passed: boolean | null;
  submittedAt: string | null;
}

interface DraftQuestion {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

const IMD_SUBJECTS = [
  "Doppler Radar Meteorology",
  "Tropical Cyclone Forecasting",
  "Numerical Weather Prediction",
  "Agrometeorology",
  "Satellite Meteorology",
];

export function TrainerDashboardClient({
  user,
  courses,
  competencies,
  initialResources,
  initialAssessments,
  feedbacks,
}: {
  user: {
    id: string;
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
      bio: string;
      bioHi: string;
    };
  };
  courses: Array<{
    id: string;
    code: string;
    title: string;
    titleHi: string;
    subject: string;
    level: string;
    durationHours: number;
    isOwn: boolean;
    moduleCount: number;
    enrollmentCount: number;
  }>;
  competencies: Array<{
    id: string;
    code: string;
    title: string;
    titleHi: string;
  }>;
  initialResources: ResourceItem[];
  initialAssessments: AssessmentItem[];
  feedbacks: Array<{
    id: string;
    rating: number;
    comment: string;
    authorName: string;
    authorNameHi: string | null;
    authorCadre: string;
    courseCode: string;
    courseTitle: string;
    courseTitleHi: string;
    createdAt: string;
  }>;
}) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TrainerTab>("LIBRARY");

  // Shared Library state
  const [resources, setResources] = useState<ResourceItem[]>(initialResources);
  const [resTitle, setResTitle] = useState("");
  const [resTitleHi, setResTitleHi] = useState("");
  const [resType, setResType] = useState<"VIDEO" | "PPT" | "PDF" | "STUDY_MATERIAL">("VIDEO");
  const [resSubject, setResSubject] = useState(IMD_SUBJECTS[0]);
  const [resCourseId, setResCourseId] = useState("");
  const [resUrl, setResUrl] = useState("");
  const [resDesc, setResDesc] = useState("");
  const [resSizeLabel, setResSizeLabel] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [savingResource, setSavingResource] = useState(false);
  const [libMsg, setLibMsg] = useState<string | null>(null);

  // Assessments & Monitoring state
  const [assessments, setAssessments] =
    useState<AssessmentItem[]>(initialAssessments);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(
    initialAssessments[0]?.id ?? ""
  );
  const [monitoringRows, setMonitoringRows] = useState<MonitoringRow[]>([]);
  const [loadingMonitor, setLoadingMonitor] = useState(false);

  // MCQ Creator state
  const [quizTitle, setQuizTitle] = useState("");
  const [quizSubject, setQuizSubject] = useState(IMD_SUBJECTS[0]);
  const [quizCourseId, setQuizCourseId] = useState(courses[0]?.id ?? "");
  const [quizCompId, setQuizCompId] = useState(competencies[0]?.id ?? "");
  const [quizPassing, setQuizPassing] = useState(70);
  const [quizDuration, setQuizDuration] = useState(15);
  const [quizDeadline, setQuizDeadline] = useState("2026-12-31T18:00");
  const [draftQuestions, setDraftQuestions] = useState<DraftQuestion[]>([
    {
      prompt: "",
      options: ["", "", "", ""],
      correctIndex: 0,
      explanation: "",
    },
  ]);
  const [creatingQuiz, setCreatingQuiz] = useState(false);
  const [quizMsg, setQuizMsg] = useState<string | null>(null);

  // Trainer Profile Editor state
  const [qualifications, setQualifications] = useState(
    user.profile.qualifications
  );
  const [experienceYears, setExperienceYears] = useState(
    user.profile.experienceYears
  );
  const [expertiseTags, setExpertiseTags] = useState(
    user.profile.subjectExpertiseTags
  );
  const [bio, setBio] = useState(user.profile.bio);
  const [bioHi, setBioHi] = useState(user.profile.bioHi);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedAssessmentId || activeTab !== "ASSESSMENTS") return;
    let cancelled = false;
    setLoadingMonitor(true);
    fetch(`/api/assessments/${selectedAssessmentId}`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data.monitoring)) {
          setMonitoringRows(data.monitoring);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingMonitor(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedAssessmentId, activeTab]);

  const handleLibraryFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setLibMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        setResUrl(data.url);
        setResSizeLabel(data.fileSizeLabel || "");
        if (!resTitle) setResTitle(file.name.replace(/\.[^.]+$/, ""));
      } else {
        setLibMsg(data.error || "File upload failed.");
      }
    } finally {
      setUploadingFile(false);
    }
  };

  const handleCreateResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingResource(true);
    setLibMsg(null);
    try {
      const res = await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: resTitle,
          titleHi: resTitleHi || resTitle,
          resourceType: resType,
          subject: resSubject,
          url: resUrl,
          description: resDesc,
          fileSizeLabel: resSizeLabel || undefined,
          courseId: resCourseId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLibMsg(data.error || "Failed to add library resource.");
        return;
      }
      setResources((prev) => [
        {
          id: data.resource.id,
          title: data.resource.title,
          titleHi: data.resource.titleHi,
          resourceType: data.resource.resourceType,
          subject: data.resource.subject,
          subjectHi: data.resource.subjectHi,
          url: data.resource.url,
          description: data.resource.description,
          descriptionHi: data.resource.descriptionHi,
          fileSizeLabel: data.resource.fileSizeLabel,
          trainerId: user.id,
          trainerName: data.resource.trainer.name,
          trainerNameHi: data.resource.trainer.nameHi,
          courseCode: data.resource.course?.code ?? null,
        },
        ...prev,
      ]);
      setResTitle("");
      setResTitleHi("");
      setResUrl("");
      setResDesc("");
      setResSizeLabel("");
      setLibMsg(
        locale === "hi"
          ? "पुस्तकालय संसाधन जोड़ा गया और प्रशिक्षुओं के लिए उपलब्ध है।"
          : "Resource added to Shared Trainer Library."
      );
      router.refresh();
    } finally {
      setSavingResource(false);
    }
  };

  const handleDeleteResource = async (id: string) => {
    const res = await fetch(`/api/library/${id}`, { method: "DELETE" });
    if (res.ok) {
      setResources((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const handleCreateAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingQuiz(true);
    setQuizMsg(null);
    try {
      const res = await fetch("/api/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: quizTitle,
          subject: quizSubject,
          courseId: quizCourseId || undefined,
          competencyId: quizCompId || undefined,
          passingScore: quizPassing,
          durationMin: quizDuration,
          deadline: quizDeadline,
          questions: draftQuestions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuizMsg(data.error || "Failed to create assessment.");
        return;
      }

      const created: AssessmentItem = {
        id: data.assessment.id,
        title: data.assessment.title,
        titleHi: data.assessment.titleHi,
        subject: data.assessment.subject,
        subjectHi: data.assessment.subjectHi,
        isBaseline: false,
        passingScore: data.assessment.passingScore,
        durationMin: data.assessment.durationMin,
        deadline: data.assessment.deadline,
        isExpired: new Date() > new Date(data.assessment.deadline),
        questionCount: data.assessment._count.questions,
        submissionCount: 0,
        courseCode: data.assessment.course?.code ?? null,
      };
      setAssessments((prev) => [created, ...prev]);
      setSelectedAssessmentId(created.id);
      setQuizTitle("");
      setDraftQuestions([
        {
          prompt: "",
          options: ["", "", "", ""],
          correctIndex: 0,
          explanation: "",
        },
      ]);
      setQuizMsg(
        locale === "hi"
          ? "MCQ मूल्यांकन सफलतापूर्वक बनाया गया।"
          : "Subject-wise MCQ assessment published with deadline."
      );
      router.refresh();
    } finally {
      setCreatingQuiz(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await fetch("/api/trainer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          qualifications,
          experienceYears,
          subjectExpertiseTags: expertiseTags,
          bio,
          bioHi,
        }),
      });
      if (res.ok) {
        setProfileMsg(
          locale === "hi"
            ? "प्रशिक्षक प्रोफ़ाइल और दक्षता टैग अपडेट हो गए।"
            : "Trainer profile & competency mapping tags updated."
        );
        router.refresh();
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const ownCourses = courses.filter((c) => c.isOwn);

  const tabs: Array<{ key: TrainerTab; labelEn: string; labelHi: string }> = [
    { key: "LIBRARY", labelEn: "Shared Trainer Library", labelHi: "साझा पुस्तकालय" },
    {
      key: "ASSESSMENTS",
      labelEn: "MCQ Builder & Monitoring",
      labelHi: "MCQ परीक्षा एवं निगरानी",
    },
    { key: "COURSES", labelEn: "Courses & Feedback", labelHi: "पाठ्यक्रम एवं प्रतिक्रिया" },
    { key: "PROFILE", labelEn: "Trainer Profile", labelHi: "प्रशिक्षक प्रोफ़ाइल" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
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
              {ownCourses.length}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "पाठ्यक्रम" : "Courses"}
            </div>
          </div>
          <div className="rounded-xl bg-purple-50 px-4 py-2.5">
            <div className="text-lg font-bold text-purple-800">
              {resources.length}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "पुस्तकालय" : "Library"}
            </div>
          </div>
          <div className="rounded-xl bg-amber-50 px-4 py-2.5">
            <div className="text-lg font-bold text-amber-800 inline-flex items-center gap-1">
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
              {user.profile.rating.toFixed(1)}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "रेटिंग" : "Rating"}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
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

      {/* TAB 1: SHARED TRAINER LIBRARY */}
      {activeTab === "LIBRARY" && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateResource}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 h-fit"
          >
            <div className="flex items-center gap-2 text-[#0c2d57]">
              <FolderKanban className="w-5 h-5 text-[#ea580c]" />
              <h2 className="font-bold text-base">
                {locale === "hi"
                  ? "नई शिक्षण सामग्री जोड़ें"
                  : "Upload / Attach Library Resource"}
              </h2>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Title (English)
              </label>
              <input
                type="text"
                required
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                placeholder="e.g., X-Band Radar Hail Nowcast Lecture"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Title (Hindi — optional)
              </label>
              <input
                type="text"
                value={resTitleHi}
                onChange={(e) => setResTitleHi(e.target.value)}
                placeholder="हिंदी शीर्षक (वैकल्पिक)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Format
                </label>
                <select
                  value={resType}
                  onChange={(e) =>
                    setResType(
                      e.target.value as "VIDEO" | "PPT" | "PDF" | "STUDY_MATERIAL"
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="VIDEO">Recorded Video</option>
                  <option value="PPT">Presentation (PPT)</option>
                  <option value="PDF">PDF Manual / SOP</option>
                  <option value="STUDY_MATERIAL">Study Material</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  IMD Subject
                </label>
                <select
                  value={resSubject}
                  onChange={(e) => setResSubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {IMD_SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Link to Course (optional)
              </label>
              <select
                value={resCourseId}
                onChange={(e) => setResCourseId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">Shared Across All Trainees</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase text-slate-600">
                File Upload or Embed / Resource URL
              </label>
              <input
                type="text"
                required
                value={resUrl}
                onChange={(e) => setResUrl(e.target.value)}
                placeholder="https://... or upload a file below"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-[#0c2d57] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploadingFile
                    ? "Uploading..."
                    : "Upload Video / PPT / PDF File"}
                </span>
                <input
                  type="file"
                  accept=".mp4,.webm,.pdf,.ppt,.pptx,.doc,.docx"
                  onChange={handleLibraryFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={resDesc}
                onChange={(e) => setResDesc(e.target.value)}
                placeholder="Brief summary for trainees..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {libMsg && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">
                {libMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={savingResource}
              className="w-full py-2.5 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {savingResource ? "Publishing..." : "Publish to Shared Library"}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="font-bold text-base text-[#0c2d57]">
              {locale === "hi"
                ? `सक्रिय पुस्तकालय संसाधन (${resources.length})`
                : `Shared Library Catalog (${resources.length})`}
            </h2>
            <div className="space-y-3">
              {resources.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-slate-200 p-4 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {r.resourceType === "VIDEO" ? (
                      <Video className="w-4 h-4 text-[#ea580c] shrink-0 mt-1" />
                    ) : (
                      <FileText className="w-4 h-4 text-[#0c2d57] shrink-0 mt-1" />
                    )}
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#154c8a]">
                        {r.resourceType} • {r.subject}
                        {r.courseCode ? ` • ${r.courseCode}` : ""}
                      </div>
                      <div className="font-semibold text-sm text-slate-900">
                        {locale === "hi" ? r.titleHi : r.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {locale === "hi" ? r.descriptionHi : r.description}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0c2d57]"
                      title="Open resource"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    {r.trainerId === user.id && (
                      <button
                        type="button"
                        onClick={() => handleDeleteResource(r.id)}
                        className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                        title="Delete resource"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SUBJECT-WISE MCQ ASSESSMENTS & TRAINEE MONITORING */}
      {activeTab === "ASSESSMENTS" && (
        <div className="space-y-6">
          {/* Monitoring Table */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[#0c2d57]">
                <Users className="w-5 h-5 text-[#ea580c]" />
                <h2 className="font-bold text-base">
                  {locale === "hi"
                    ? "प्रशिक्षु परीक्षा भागीदारी और स्कोर निगरानी"
                    : "Trainee Assessment Participation & Score Monitoring"}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={selectedAssessmentId}
                  onChange={(e) => setSelectedAssessmentId(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs bg-white max-w-xs"
                >
                  {assessments.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title} ({a.isExpired ? "Expired" : "Active"})
                    </option>
                  ))}
                </select>
                {selectedAssessmentId && (
                  <Link
                    href={`/assessments/${selectedAssessmentId}`}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 text-[#0c2d57] text-xs font-semibold hover:bg-blue-100 shrink-0"
                  >
                    Open Detail
                  </Link>
                )}
              </div>
            </div>

            {loadingMonitor ? (
              <p className="text-xs text-slate-500">Loading monitoring data...</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2.5 px-3">Trainee</th>
                      <th className="py-2.5 px-3">Division</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Score</th>
                      <th className="py-2.5 px-3">Submitted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {monitoringRows.map((row) => (
                      <tr key={row.userId}>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900 text-xs">
                            {locale === "hi" && row.nameHi
                              ? row.nameHi
                              : row.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {row.cadre}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-slate-600">
                          {row.department}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              row.status === "SUBMITTED"
                                ? "bg-emerald-50 text-emerald-700"
                                : row.status === "MISSED_DEADLINE"
                                ? "bg-red-50 text-red-700"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-xs font-bold text-slate-900">
                          {row.scorePct !== null
                            ? `${row.scorePct}% (${row.passed ? "PASS" : "FAIL"})`
                            : "—"}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-slate-500">
                          {row.submittedAt
                            ? new Date(row.submittedAt).toLocaleString()
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Create New MCQ Assessment with Deadline */}
          <form
            onSubmit={handleCreateAssessment}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-2 text-[#0c2d57]">
              <ClipboardCheck className="w-5 h-5 text-[#ea580c]" />
              <h2 className="font-bold text-base">
                {locale === "hi"
                  ? "नई समयबद्ध MCQ परीक्षा बनाएं"
                  : "Create Subject-Wise MCQ Assessment (With Strict Deadline)"}
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Assessment Title
                </label>
                <input
                  type="text"
                  required
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  placeholder="e.g., Week 2 Severe Convective Storm Evaluation"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Subject
                </label>
                <select
                  value={quizSubject}
                  onChange={(e) => setQuizSubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {IMD_SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Linked Course
                </label>
                <select
                  value={quizCourseId}
                  onChange={(e) => setQuizCourseId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Competency Domain
                </label>
                <select
                  value={quizCompId}
                  onChange={(e) => setQuizCompId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {competencies.map((comp) => (
                    <option key={comp.id} value={comp.id}>
                      {comp.code} — {comp.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Strict Deadline
                </label>
                <input
                  type="datetime-local"
                  required
                  value={quizDeadline}
                  onChange={(e) => setQuizDeadline(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Passing Score (%)
                </label>
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={quizPassing}
                  onChange={(e) =>
                    setQuizPassing(Number.parseInt(e.target.value, 10) || 70)
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Duration (Minutes)
                </label>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={quizDuration}
                  onChange={(e) =>
                    setQuizDuration(Number.parseInt(e.target.value, 10) || 15)
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-800">
                  MCQ Questions ({draftQuestions.length})
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setDraftQuestions((prev) => [
                      ...prev,
                      {
                        prompt: "",
                        options: ["", "", "", ""],
                        correctIndex: 0,
                        explanation: "",
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Question</span>
                </button>
              </div>

              {draftQuestions.map((q, qIdx) => (
                <div
                  key={qIdx}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0c2d57]">
                      Question {qIdx + 1}
                    </span>
                    {draftQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraftQuestions((prev) =>
                            prev.filter((_, i) => i !== qIdx)
                          )
                        }
                        className="text-xs text-red-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    required
                    value={q.prompt}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraftQuestions((prev) =>
                        prev.map((item, i) =>
                          i === qIdx ? { ...item, prompt: val } : item
                        )
                      );
                    }}
                    placeholder="Enter meteorological question prompt..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  />

                  <div className="grid sm:grid-cols-2 gap-2">
                    {q.options.map((opt, optIdx) => (
                      <div
                        key={optIdx}
                        className="flex items-center gap-2 bg-white rounded-lg border border-slate-300 px-2.5 py-1.5"
                      >
                        <input
                          type="radio"
                          name={`correct-${qIdx}`}
                          checked={q.correctIndex === optIdx}
                          onChange={() =>
                            setDraftQuestions((prev) =>
                              prev.map((item, i) =>
                                i === qIdx
                                  ? { ...item, correctIndex: optIdx }
                                  : item
                              )
                            )
                          }
                          title="Mark as correct option"
                        />
                        <input
                          type="text"
                          required
                          value={opt}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraftQuestions((prev) =>
                              prev.map((item, i) => {
                                if (i !== qIdx) return item;
                                const nextOpts: [
                                  string,
                                  string,
                                  string,
                                  string
                                ] = [...item.options] as [
                                  string,
                                  string,
                                  string,
                                  string
                                ];
                                nextOpts[optIdx] = val;
                                return { ...item, options: nextOpts };
                              })
                            );
                          }}
                          placeholder={`Option ${optIdx + 1}`}
                          className="w-full text-xs focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {quizMsg && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">
                {quizMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={creatingQuiz}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0c2d57] hover:bg-[#133e75] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <CalendarClock className="w-4 h-4" />
              <span>
                {creatingQuiz
                  ? "Publishing..."
                  : "Publish Timed MCQ Assessment"}
              </span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: AUTHORED COURSES & FEEDBACK */}
      {activeTab === "COURSES" && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-[#0c2d57]">
              <BookOpen className="w-5 h-5 text-[#ea580c]" />
              <h2 className="font-bold text-base">
                {locale === "hi"
                  ? "मेरे द्वारा संचालित पाठ्यक्रम"
                  : "Authored IMD Courses"}
              </h2>
            </div>
            <div className="space-y-3">
              {ownCourses.map((c) => (
                <Link
                  key={c.id}
                  href={`/courses/${c.id}`}
                  className="rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-3 hover:border-[#0c2d57] transition block"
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
                    {c.moduleCount} modules • {c.enrollmentCount} trainees
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base text-[#0c2d57]">
                {locale === "hi"
                  ? "प्रशिक्षु प्रतिक्रिया एवं रेटिंग"
                  : "Trainee Course & Material Feedback"}
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                {user.profile.rating.toFixed(1)} avg
              </span>
            </div>

            {feedbacks.length === 0 ? (
              <p className="text-xs text-slate-500">
                No trainee feedback received yet.
              </p>
            ) : (
              <div className="space-y-3">
                {feedbacks.map((fb) => (
                  <div
                    key={fb.id}
                    className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">
                        {locale === "hi" && fb.authorNameHi
                          ? fb.authorNameHi
                          : fb.authorName}{" "}
                        • {fb.courseCode}
                      </span>
                      <span className="font-bold text-amber-700">
                        {fb.rating}/5 ★
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">{fb.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: TRAINER PROFILE EDITOR */}
      {activeTab === "PROFILE" && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 max-w-3xl"
        >
          <div className="flex items-center gap-2 text-[#0c2d57]">
            <UserCog className="w-5 h-5 text-[#ea580c]" />
            <h2 className="font-bold text-lg">
              {locale === "hi"
                ? "प्रशिक्षक प्रोफ़ाइल और दक्षता मैपिंग टैग"
                : "Trainer Profile & Competency Mapping Tags"}
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Qualifications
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
                Years of Experience
              </label>
              <input
                type="number"
                min={0}
                value={experienceYears}
                onChange={(e) =>
                  setExperienceYears(Number.parseInt(e.target.value, 10) || 0)
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Subject Expertise Tags (Comma-separated — powers Competency Mapping)
            </label>
            <input
              type="text"
              value={expertiseTags}
              onChange={(e) => setExpertiseTags(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Bio (English)
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Bio (Hindi)
            </label>
            <textarea
              rows={2}
              value={bioHi}
              onChange={(e) => setBioHi(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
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
            {savingProfile ? "Saving..." : "Save Trainer Profile"}
          </button>
        </form>
      )}
    </div>
  );
}
