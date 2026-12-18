"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  FolderKanban,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  UserCog,
  Users,
  Video,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import {
  ResourceViewerModal,
  type ViewerResourceItem,
} from "./ResourceViewerModal";
import { downloadCsvFile } from "@/lib/csv";
import { formatEnumLabel } from "@/lib/format";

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
  courseId?: string | null;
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
  enableProctoring: boolean;
  requireWebcam: boolean;
  maxAttempts: number;
  deadline: string | null;
  isExpired: boolean;
  questionCount: number;
  submissionCount: number;
  flaggedCount: number;
  autoSubmittedCount: number;
  courseCode: string | null;
}

interface CourseRosterItem {
  userId: string;
  name: string;
  nameHi: string | null;
  email: string;
  department: string;
  status: string;
  progressPct: number;
  completedAt: string | null;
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
  attemptsUsed?: number;
  proctoringStatus?: string | null;
  violationCount?: number;
  autoSubmitted?: boolean;
  webcamActive?: boolean;
  violationLogs?: Array<{ timestamp: string; type: string; message: string }>;
}

interface DraftQuestion {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

interface DraftModule {
  title: string;
  contentType: "READING" | "VIDEO" | "PPT" | "PDF";
  contentUrl: string;
  body: string;
  durationMin: number;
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
  courses: initialCourses,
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
    description?: string;
    descriptionHi?: string;
    subject: string;
    level: string;
    durationHours: number;
    isPublished?: boolean;
    isOwn: boolean;
    moduleCount: number;
    enrollmentCount: number;
    certificatesCount?: number;
    enrollments?: CourseRosterItem[];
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
  const [courses, setCourses] = useState(initialCourses);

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
  const [libSearch, setLibSearch] = useState("");
  const [libSubjectFilter, setLibSubjectFilter] = useState("ALL");
  const [libFormatFilter, setLibFormatFilter] = useState("ALL");
  const [editingResourceId, setEditingResourceId] = useState<string | null>(null);
  const [previewResource, setPreviewResource] =
    useState<ViewerResourceItem | null>(null);

  // Assessments & Monitoring state
  const [assessments, setAssessments] =
    useState<AssessmentItem[]>(initialAssessments);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(
    initialAssessments[0]?.id ?? ""
  );
  const [monitoringRows, setMonitoringRows] = useState<MonitoringRow[]>([]);
  const [loadingMonitor, setLoadingMonitor] = useState(false);
  const [expandedMonitorUserId, setExpandedMonitorUserId] = useState<
    string | null
  >(null);
  const [resettingUserId, setResettingUserId] = useState<string | null>(null);

  // Edit Assessment state
  const [editingAssessmentId, setEditingAssessmentId] = useState<string | null>(null);
  const [editQuizTitle, setEditQuizTitle] = useState("");
  const [editQuizDeadline, setEditQuizDeadline] = useState("");
  const [editQuizPassing, setEditQuizPassing] = useState(70);
  const [editQuizDuration, setEditQuizDuration] = useState(15);
  const [editQuizMaxAttempts, setEditQuizMaxAttempts] = useState(2);
  const [editQuizProctor, setEditQuizProctor] = useState(true);
  const [editQuizWebcam, setEditQuizWebcam] = useState(true);
  const [savingQuizEdit, setSavingQuizEdit] = useState(false);

  // MCQ Creator state
  const [quizTitle, setQuizTitle] = useState("");
  const [quizSubject, setQuizSubject] = useState(IMD_SUBJECTS[0]);
  const [quizCourseId, setQuizCourseId] = useState(initialCourses[0]?.id ?? "");
  const [quizCompId, setQuizCompId] = useState(competencies[0]?.id ?? "");
  const [quizPassing, setQuizPassing] = useState(70);
  const [quizDuration, setQuizDuration] = useState(15);
  const [quizDeadline, setQuizDeadline] = useState("2026-12-31T18:00");
  const [quizEnableProctoring, setQuizEnableProctoring] = useState(true);
  const [quizRequireWebcam, setQuizRequireWebcam] = useState(true);
  const [quizMaxAttempts, setQuizMaxAttempts] = useState(2);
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

  // Course & Module Creator state
  const [courseCode, setCourseCode] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [courseTitleHi, setCourseTitleHi] = useState("");
  const [courseDesc, setCourseDesc] = useState("");
  const [courseSubject, setCourseSubject] = useState(IMD_SUBJECTS[0]);
  const [courseLevel, setCourseLevel] = useState("Intermediate");
  const [courseHours, setCourseHours] = useState(4);
  const [courseCompId, setCourseCompId] = useState(competencies[0]?.id ?? "");
  const [draftModules, setDraftModules] = useState<DraftModule[]>([
    {
      title: "",
      contentType: "READING",
      contentUrl: "",
      body: "",
      durationMin: 25,
    },
  ]);
  const [uploadingModIdx, setUploadingModIdx] = useState<number | null>(null);
  const [creatingCourse, setCreatingCourse] = useState(false);
  const [courseMsg, setCourseMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [expandedRosterCourseId, setExpandedRosterCourseId] = useState<
    string | null
  >(null);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editCourseTitle, setEditCourseTitle] = useState("");
  const [editCourseTitleHi, setEditCourseTitleHi] = useState("");
  const [editCourseDesc, setEditCourseDesc] = useState("");
  const [editCourseSubject, setEditCourseSubject] = useState(IMD_SUBJECTS[0]);
  const [editCourseLevel, setEditCourseLevel] = useState("Intermediate");
  const [editCourseHours, setEditCourseHours] = useState(4);
  const [editCoursePublished, setEditCoursePublished] = useState(true);
  const [appendModuleTitle, setAppendModuleTitle] = useState("");
  const [appendModuleType, setAppendModuleType] =
    useState<DraftModule["contentType"]>("READING");
  const [appendModuleUrl, setAppendModuleUrl] = useState("");
  const [appendModuleBody, setAppendModuleBody] = useState("");
  const [savingCourseEdit, setSavingCourseEdit] = useState(false);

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

  const resetLibraryForm = () => {
    setEditingResourceId(null);
    setResTitle("");
    setResTitleHi("");
    setResType("VIDEO");
    setResSubject(IMD_SUBJECTS[0]);
    setResCourseId("");
    setResUrl("");
    setResDesc("");
    setResSizeLabel("");
  };

  const handleCreateResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingResource(true);
    setLibMsg(null);
    try {
      const targetUrl = editingResourceId
        ? `/api/library/${editingResourceId}`
        : "/api/library";
      const method = editingResourceId ? "PATCH" : "POST";
      const res = await fetch(targetUrl, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: resTitle,
          titleHi: resTitleHi || resTitle,
          resourceType: resType,
          subject: resSubject,
          url: resUrl,
          description: resDesc,
          fileSizeLabel: resSizeLabel || undefined,
          courseId: resCourseId || (editingResourceId ? null : undefined),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLibMsg(data.error || "Failed to save library resource.");
        return;
      }
      const mappedItem: ResourceItem = {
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
        courseId: data.resource.course?.id ?? null,
        courseCode: data.resource.course?.code ?? null,
      };
      if (editingResourceId) {
        setResources((prev) =>
          prev.map((item) =>
            item.id === editingResourceId ? mappedItem : item
          )
        );
        setLibMsg(
          locale === "hi"
            ? "पुस्तकालय संसाधन अपडेट हो गया।"
            : "Library resource updated."
        );
      } else {
        setResources((prev) => [mappedItem, ...prev]);
        setLibMsg(
          locale === "hi"
            ? "पुस्तकालय संसाधन जोड़ा गया और प्रशिक्षुओं के लिए उपलब्ध है।"
            : "Resource added to Shared Trainer Library."
        );
      }
      resetLibraryForm();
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
          enableProctoring: quizEnableProctoring,
          requireWebcam: quizEnableProctoring ? quizRequireWebcam : false,
          maxAttempts: quizMaxAttempts,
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
        enableProctoring: data.assessment.enableProctoring ?? quizEnableProctoring,
        requireWebcam: data.assessment.requireWebcam ?? quizRequireWebcam,
        maxAttempts: data.assessment.maxAttempts ?? quizMaxAttempts,
        deadline: data.assessment.deadline,
        isExpired: new Date() > new Date(data.assessment.deadline),
        questionCount: data.assessment._count.questions,
        submissionCount: 0,
        flaggedCount: 0,
        autoSubmittedCount: 0,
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

  const handleResetTraineeAttempt = async (
    traineeId: string,
    traineeName: string
  ) => {
    if (!selectedAssessmentId) return;
    const confirmed = window.confirm(
      locale === "hi"
        ? `क्या आप ${traineeName} का नवीनतम प्रयास रीसेट करना चाहते हैं?`
        : `Reset latest submission attempt for ${traineeName} so they can retry?`
    );
    if (!confirmed) return;
    setResettingUserId(traineeId);
    try {
      const res = await fetch(
        `/api/assessments/${selectedAssessmentId}?resetUserId=${encodeURIComponent(
          traineeId
        )}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const refreshed = await fetch(`/api/assessments/${selectedAssessmentId}`);
        if (refreshed.ok) {
          const data = await refreshed.json();
          if (Array.isArray(data.monitoring)) {
            setMonitoringRows(data.monitoring);
          }
        }
        router.refresh();
      }
    } finally {
      setResettingUserId(null);
    }
  };

  const handleSaveAssessmentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAssessmentId) return;
    setSavingQuizEdit(true);
    setQuizMsg(null);
    try {
      const res = await fetch(`/api/assessments/${editingAssessmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editQuizTitle,
          deadline: editQuizDeadline || null,
          passingScore: editQuizPassing,
          durationMin: editQuizDuration,
          maxAttempts: editQuizMaxAttempts,
          enableProctoring: editQuizProctor,
          requireWebcam: editQuizProctor ? editQuizWebcam : false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuizMsg(data.error || "Failed to update assessment.");
        return;
      }
      setAssessments((prev) =>
        prev.map((a) =>
          a.id === editingAssessmentId
            ? {
                ...a,
                title: data.assessment.title,
                titleHi: data.assessment.titleHi,
                deadline: data.assessment.deadline,
                isExpired: data.assessment.isExpired,
                passingScore: data.assessment.passingScore,
                durationMin: data.assessment.durationMin,
                maxAttempts: data.assessment.maxAttempts,
                enableProctoring: data.assessment.enableProctoring,
                requireWebcam: data.assessment.requireWebcam,
              }
            : a
        )
      );
      setEditingAssessmentId(null);
      setQuizMsg(
        locale === "hi"
          ? "परीक्षा सेटिंग्स अपडेट हो गईं।"
          : "Assessment settings & deadline updated."
      );
      router.refresh();
    } finally {
      setSavingQuizEdit(false);
    }
  };

  const handleDeleteAssessment = async (a: AssessmentItem) => {
    if (a.isBaseline) return;
    const ok = window.confirm(
      locale === "hi"
        ? `क्या आप "${a.titleHi}" परीक्षा को हटाना चाहते हैं?`
        : `Delete assessment "${a.title}"? This will remove all questions and submissions.`
    );
    if (!ok) return;
    const res = await fetch(`/api/assessments/${a.id}`, { method: "DELETE" });
    if (res.ok) {
      setAssessments((prev) => {
        const next = prev.filter((item) => item.id !== a.id);
        if (selectedAssessmentId === a.id) {
          setSelectedAssessmentId(next[0]?.id ?? "");
        }
        return next;
      });
      router.refresh();
    }
  };

  const handleSaveCourseEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourseId) return;
    setSavingCourseEdit(true);
    setCourseMsg(null);
    try {
      const payload: Record<string, unknown> = {
        title: editCourseTitle,
        titleHi: editCourseTitleHi || editCourseTitle,
        description: editCourseDesc,
        subject: editCourseSubject,
        level: editCourseLevel,
        durationHours: editCourseHours,
        isPublished: editCoursePublished,
      };
      if (appendModuleTitle.trim() && appendModuleBody.trim()) {
        payload.newModule = {
          title: appendModuleTitle.trim(),
          contentType: appendModuleType,
          contentUrl: appendModuleUrl.trim() || null,
          body: appendModuleBody.trim(),
          durationMin: 25,
        };
      }
      const res = await fetch(`/api/courses/${editingCourseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setCourseMsg({
          type: "err",
          text: data.error || "Failed to update course.",
        });
        return;
      }
      setCourses((prev) =>
        prev.map((c) =>
          c.id === editingCourseId
            ? {
                ...c,
                title: data.course.title,
                titleHi: data.course.titleHi,
                description: data.course.description,
                descriptionHi: data.course.descriptionHi,
                subject: data.course.subject,
                level: data.course.level,
                durationHours: data.course.durationHours,
                isPublished: data.course.isPublished,
                moduleCount: data.course._count?.modules ?? c.moduleCount,
              }
            : c
        )
      );
      setEditingCourseId(null);
      setAppendModuleTitle("");
      setAppendModuleUrl("");
      setAppendModuleBody("");
      setCourseMsg({
        type: "ok",
        text:
          locale === "hi"
            ? `${data.course.code} पाठ्यक्रम अपडेट हो गया।`
            : `${data.course.code} updated successfully.`,
      });
      router.refresh();
    } finally {
      setSavingCourseEdit(false);
    }
  };

  const handleDeleteCourse = async (courseId: string, code: string) => {
    const ok = window.confirm(
      locale === "hi"
        ? `क्या आप पाठ्यक्रम ${code} को हटाना चाहते हैं?`
        : `Delete course ${code}? Enrolled trainees and modules will be removed.`
    );
    if (!ok) return;
    const res = await fetch(`/api/courses/${courseId}`, { method: "DELETE" });
    if (res.ok) {
      setCourses((prev) => prev.filter((c) => c.id !== courseId));
      if (editingCourseId === courseId) setEditingCourseId(null);
      router.refresh();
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

  const handleModuleUpload = async (
    modIdx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingModIdx(modIdx);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        setDraftModules((prev) =>
          prev.map((m, idx) =>
            idx === modIdx ? { ...m, contentUrl: data.url } : m
          )
        );
      }
    } finally {
      setUploadingModIdx(null);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingCourse(true);
    setCourseMsg(null);
    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: courseCode,
          title: courseTitle,
          titleHi: courseTitleHi || courseTitle,
          description: courseDesc,
          subject: courseSubject,
          level: courseLevel,
          durationHours: courseHours,
          competencyId: courseCompId || undefined,
          modules: draftModules,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCourseMsg({
          type: "err",
          text: data.error || "Failed to create course.",
        });
        return;
      }

      setCourses((prev) => [
        {
          id: data.course.id,
          code: data.course.code,
          title: data.course.title,
          titleHi: data.course.titleHi,
          description: data.course.description,
          descriptionHi: data.course.descriptionHi,
          subject: data.course.subject,
          level: data.course.level,
          durationHours: data.course.durationHours,
          isPublished: true,
          isOwn: true,
          moduleCount: data.course._count?.modules ?? draftModules.length,
          enrollmentCount: 0,
          certificatesCount: 0,
          enrollments: [],
        },
        ...prev,
      ]);
      setCourseCode("");
      setCourseTitle("");
      setCourseTitleHi("");
      setCourseDesc("");
      setDraftModules([
        {
          title: "",
          contentType: "READING",
          contentUrl: "",
          body: "",
          durationMin: 25,
        },
      ]);
      setCourseMsg({
        type: "ok",
        text:
          locale === "hi"
            ? `${data.course.code} पाठ्यक्रम और मॉड्यूल प्रकाशित हो गए हैं।`
            : `${data.course.code} published with ${data.course._count?.modules ?? draftModules.length} module(s).`,
      });
      router.refresh();
    } finally {
      setCreatingCourse(false);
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
            <div className="flex items-center justify-between gap-2 text-[#0c2d57]">
              <div className="flex items-center gap-2">
                <FolderKanban className="w-5 h-5 text-[#ea580c]" />
                <h2 className="font-bold text-base">
                  {editingResourceId
                    ? locale === "hi"
                      ? "पुस्तकालय संसाधन संपादित करें"
                      : "Edit Library Resource"
                    : locale === "hi"
                    ? "नई शिक्षण सामग्री जोड़ें"
                    : "Upload / Attach Library Resource"}
                </h2>
              </div>
              {editingResourceId && (
                <button
                  type="button"
                  onClick={resetLibraryForm}
                  className="text-xs text-slate-500 hover:underline cursor-pointer"
                >
                  {locale === "hi" ? "रद्द करें" : "Cancel"}
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                {locale === "hi" ? "शीर्षक (अंग्रेज़ी)" : "Title (English)"}
              </label>
              <input
                type="text"
                required
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                placeholder={
                  locale === "hi"
                    ? "उदा., X-बैंड रडार ओलावृष्टि व्याख्यान"
                    : "e.g., X-Band Radar Hail Nowcast Lecture"
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                {locale === "hi"
                  ? "शीर्षक (हिंदी — वैकल्पिक)"
                  : "Title (Hindi — optional)"}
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
                  {locale === "hi" ? "प्रारूप" : "Format"}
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
                  <option value="VIDEO">
                    {locale === "hi" ? "रिकॉर्डेड वीडियो" : "Recorded Video"}
                  </option>
                  <option value="PPT">
                    {locale === "hi" ? "प्रस्तुति (PPT)" : "Presentation (PPT)"}
                  </option>
                  <option value="PDF">
                    {locale === "hi" ? "PDF मैनुअल / SOP" : "PDF Manual / SOP"}
                  </option>
                  <option value="STUDY_MATERIAL">
                    {locale === "hi" ? "अध्ययन सामग्री" : "Study Material"}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi" ? "आईएमडी विषय" : "IMD Subject"}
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
                {locale === "hi"
                  ? "पाठ्यक्रम से जोड़ें (वैकल्पिक)"
                  : "Link to Course (optional)"}
              </label>
              <select
                value={resCourseId}
                onChange={(e) => setResCourseId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">
                  {locale === "hi"
                    ? "सभी प्रशिक्षुओं के लिए साझा"
                    : "Shared Across All Trainees"}
                </option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {locale === "hi" ? c.titleHi : c.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase text-slate-600">
                {locale === "hi"
                  ? "फ़ाइल अपलोड या संसाधन URL"
                  : "File Upload or Embed / Resource URL"}
              </label>
              <input
                type="text"
                required
                value={resUrl}
                onChange={(e) => setResUrl(e.target.value)}
                placeholder={
                  locale === "hi"
                    ? "https://... या नीचे से फ़ाइल अपलोड करें"
                    : "https://... or upload a file below"
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-[#0c2d57] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploadingFile
                    ? locale === "hi"
                      ? "अपलोड हो रहा है..."
                      : "Uploading..."
                    : locale === "hi"
                    ? "वीडियो / PPT / PDF अपलोड करें"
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
                {locale === "hi" ? "विवरण" : "Description"}
              </label>
              <textarea
                rows={2}
                value={resDesc}
                onChange={(e) => setResDesc(e.target.value)}
                placeholder={
                  locale === "hi"
                    ? "प्रशिक्षुओं के लिए संक्षिप्त सारांश..."
                    : "Brief summary for trainees..."
                }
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
              {savingResource
                ? locale === "hi"
                  ? "सहेजा जा रहा है..."
                  : "Saving..."
                : editingResourceId
                ? locale === "hi"
                  ? "संसाधन अपडेट करें"
                  : "Update Resource"
                : locale === "hi"
                ? "साझा पुस्तकालय में प्रकाशित करें"
                : "Publish to Shared Library"}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-base text-[#0c2d57]">
                {locale === "hi"
                  ? `सक्रिय पुस्तकालय संसाधन (${resources.length})`
                  : `Shared Library Catalog (${resources.length})`}
              </h2>
            </div>

            <div className="grid sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-5 relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={libSearch}
                  onChange={(e) => setLibSearch(e.target.value)}
                  placeholder={
                    locale === "hi"
                      ? "शीर्षक या विषय खोजें..."
                      : "Search title or description..."
                  }
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div className="sm:col-span-4">
                <select
                  value={libSubjectFilter}
                  onChange={(e) => setLibSubjectFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                >
                  <option value="ALL">
                    {locale === "hi" ? "सभी विषय" : "All Subjects"}
                  </option>
                  {IMD_SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <select
                  value={libFormatFilter}
                  onChange={(e) => setLibFormatFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                >
                  <option value="ALL">
                    {locale === "hi" ? "सभी प्रारूप" : "All Formats"}
                  </option>
                  <option value="VIDEO">
                    {formatEnumLabel("VIDEO", locale)}
                  </option>
                  <option value="PPT">{formatEnumLabel("PPT", locale)}</option>
                  <option value="PDF">{formatEnumLabel("PDF", locale)}</option>
                  <option value="STUDY_MATERIAL">
                    {formatEnumLabel("STUDY_MATERIAL", locale)}
                  </option>
                </select>
              </div>
            </div>

            <div className="space-y-3">
              {resources
                .filter((r) => {
                  if (
                    libSubjectFilter !== "ALL" &&
                    r.subject !== libSubjectFilter
                  ) {
                    return false;
                  }
                  if (
                    libFormatFilter !== "ALL" &&
                    r.resourceType !== libFormatFilter
                  ) {
                    return false;
                  }
                  const q = libSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    r.title.toLowerCase().includes(q) ||
                    r.titleHi.toLowerCase().includes(q) ||
                    r.subject.toLowerCase().includes(q) ||
                    r.description.toLowerCase().includes(q)
                  );
                })
                .map((r) => (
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
                          {formatEnumLabel(r.resourceType, locale)} •{" "}
                          {locale === "hi" ? r.subjectHi : r.subject}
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
                      <button
                        type="button"
                        onClick={() => setPreviewResource(r)}
                        className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0c2d57] text-xs font-semibold cursor-pointer"
                      >
                        {locale === "hi" ? "खोलें" : "Open"}
                      </button>
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0c2d57]"
                        title={
                          locale === "hi"
                            ? "नए टैब में खोलें"
                            : "Open in new tab"
                        }
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      {r.trainerId === user.id && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingResourceId(r.id);
                              setResTitle(r.title);
                              setResTitleHi(r.titleHi);
                              setResType(
                                (["VIDEO", "PPT", "PDF", "STUDY_MATERIAL"].includes(
                                  r.resourceType
                                )
                                  ? r.resourceType
                                  : "STUDY_MATERIAL") as
                                  | "VIDEO"
                                  | "PPT"
                                  | "PDF"
                                  | "STUDY_MATERIAL"
                              );
                              setResSubject(r.subject);
                              setResCourseId(r.courseId ?? "");
                              setResUrl(r.url);
                              setResDesc(r.description);
                              setResSizeLabel(r.fileSizeLabel ?? "");
                              setLibMsg(null);
                            }}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                            title={locale === "hi" ? "संपादित करें" : "Edit resource"}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteResource(r.id)}
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                            title="Delete resource"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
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
          {/* Assessments Directory with Proctoring Flag Pills & Edit/Delete */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#0c2d57]">
                <ShieldCheck className="w-5 h-5 text-[#ea580c]" />
                <h2 className="font-bold text-base">
                  {locale === "hi"
                    ? "प्रकाशित MCQ परीक्षाएं एवं प्रॉक्टरिंग स्थिति"
                    : "Assessments & Proctoring Integrity Flags"}
                </h2>
              </div>
              <span className="text-xs text-slate-500">
                {assessments.length}{" "}
                {locale === "hi" ? "मूल्यांकन" : "assessments"}
              </span>
            </div>

            <div className="grid md:grid-cols-2 gap-3">
              {assessments.map((a) => (
                <div
                  key={a.id}
                  className={`rounded-xl border p-4 space-y-2.5 ${
                    selectedAssessmentId === a.id
                      ? "border-[#0c2d57] bg-blue-50/30"
                      : "border-slate-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        {a.courseCode && (
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0c2d57] text-[10px] font-bold">
                            {a.courseCode}
                          </span>
                        )}
                        {a.isBaseline && (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                            {locale === "hi" ? "आधारभूत" : "Baseline"}
                          </span>
                        )}
                        {a.autoSubmittedCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-800 text-[10px] font-bold">
                            <ShieldAlert className="w-3 h-3" />
                            <span>
                              {a.autoSubmittedCount}{" "}
                              {locale === "hi" ? "स्वतः सबमिट" : "Auto-Submitted"}
                            </span>
                          </span>
                        ) : a.flaggedCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                            <AlertTriangle className="w-3 h-3" />
                            <span>
                              {a.flaggedCount}{" "}
                              {locale === "hi" ? "चिह्नित" : "Flagged"}
                            </span>
                          </span>
                        ) : a.submissionCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            <ShieldCheck className="w-3 h-3" />
                            <span>{locale === "hi" ? "सभी स्वच्छ" : "All Clean"}</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                            {locale === "hi" ? "कोई सबमिशन नहीं" : "No Submissions"}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedAssessmentId(a.id)}
                        className="text-left font-bold text-sm text-slate-900 hover:text-[#0c2d57] cursor-pointer"
                      >
                        {locale === "hi" ? a.titleHi : a.title}
                      </button>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {a.questionCount} MCQs • {a.durationMin}m •{" "}
                        {locale === "hi" ? "उत्तीर्ण" : "Pass"} {a.passingScore}% •{" "}
                        {locale === "hi" ? "अधिकतम प्रयास" : "Max"} {a.maxAttempts}
                        {a.deadline
                          ? ` • ${new Date(a.deadline).toLocaleDateString()}`
                          : ""}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAssessmentId(a.id);
                          setEditQuizTitle(a.title);
                          setEditQuizDeadline(
                            a.deadline
                              ? new Date(a.deadline).toISOString().slice(0, 16)
                              : ""
                          );
                          setEditQuizPassing(a.passingScore);
                          setEditQuizDuration(a.durationMin);
                          setEditQuizMaxAttempts(a.maxAttempts);
                          setEditQuizProctor(a.enableProctoring);
                          setEditQuizWebcam(a.requireWebcam);
                        }}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        title={locale === "hi" ? "संपादित करें" : "Edit assessment"}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {!a.isBaseline && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAssessment(a)}
                          className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                          title={locale === "hi" ? "हटाएं" : "Delete assessment"}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {editingAssessmentId && (
              <form
                onSubmit={handleSaveAssessmentEdit}
                className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-xs uppercase text-[#0c2d57]">
                    {locale === "hi"
                      ? "परीक्षा एवं समय-सीमा संपादन"
                      : "Edit Assessment Settings & Deadline"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingAssessmentId(null)}
                    className="text-xs text-slate-500 hover:underline cursor-pointer"
                  >
                    {locale === "hi" ? "रद्द करें" : "Cancel"}
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {locale === "hi" ? "शीर्षक" : "Title"}
                    </label>
                    <input
                      type="text"
                      required
                      value={editQuizTitle}
                      onChange={(e) => setEditQuizTitle(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {locale === "hi" ? "अंतिम तिथि" : "Deadline"}
                    </label>
                    <input
                      type="datetime-local"
                      value={editQuizDeadline}
                      onChange={(e) => setEditQuizDeadline(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {locale === "hi" ? "उत्तीर्ण %" : "Pass %"}
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={editQuizPassing}
                      onChange={(e) =>
                        setEditQuizPassing(
                          Number.parseInt(e.target.value, 10) || 70
                        )
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        {locale === "hi" ? "मिनट" : "Min"}
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={180}
                        value={editQuizDuration}
                        onChange={(e) =>
                          setEditQuizDuration(
                            Number.parseInt(e.target.value, 10) || 15
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        {locale === "hi" ? "प्रयास" : "Tries"}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={editQuizMaxAttempts}
                        onChange={(e) =>
                          setEditQuizMaxAttempts(
                            Math.min(
                              5,
                              Math.max(1, Number.parseInt(e.target.value, 10) || 2)
                            )
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editQuizProctor}
                        onChange={(e) => {
                          setEditQuizProctor(e.target.checked);
                          if (!e.target.checked) setEditQuizWebcam(false);
                        }}
                      />
                      <span>
                        {locale === "hi" ? "प्रॉक्टरिंग सक्रिय" : "Proctoring Enabled"}
                      </span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!editQuizProctor}
                        checked={editQuizProctor && editQuizWebcam}
                        onChange={(e) => setEditQuizWebcam(e.target.checked)}
                      />
                      <span>
                        {locale === "hi" ? "वेबकैम आवश्यक" : "Webcam Required"}
                      </span>
                    </label>
                  </div>
                  <button
                    type="submit"
                    disabled={savingQuizEdit}
                    className="px-4 py-1.5 rounded-lg bg-[#0c2d57] hover:bg-[#133e75] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {savingQuizEdit
                      ? locale === "hi"
                        ? "सहेज रहा है..."
                        : "Saving..."
                      : locale === "hi"
                      ? "परिवर्तन सहेजें"
                      : "Save Changes"}
                  </button>
                </div>
              </form>
            )}
          </div>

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

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedAssessmentId}
                  onChange={(e) => setSelectedAssessmentId(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs bg-white max-w-xs"
                >
                  {assessments.map((a) => (
                    <option key={a.id} value={a.id}>
                      {locale === "hi" ? a.titleHi : a.title} (
                      {a.isExpired
                        ? locale === "hi"
                          ? "समाप्त"
                          : "Expired"
                        : locale === "hi"
                        ? "सक्रिय"
                        : "Active"}
                      )
                    </option>
                  ))}
                </select>
                {selectedAssessmentId && (
                  <Link
                    href={`/assessments/${selectedAssessmentId}`}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 text-[#0c2d57] text-xs font-semibold hover:bg-blue-100 shrink-0"
                  >
                    {locale === "hi" ? "विवरण खोलें" : "Open Detail"}
                  </Link>
                )}
                <button
                  type="button"
                  disabled={monitoringRows.length === 0}
                  onClick={() => {
                    const active = assessments.find(
                      (a) => a.id === selectedAssessmentId
                    );
                    downloadCsvFile(
                      `assessment-scores-${selectedAssessmentId || "all"}.csv`,
                      [
                        "Assessment",
                        "Trainee Name",
                        "Email",
                        "Division",
                        "Cadre",
                        "Status",
                        "Score (%)",
                        "Result",
                        "Integrity Status",
                        "Violations",
                        "Submitted At",
                      ],
                      monitoringRows.map((r) => [
                        active?.title ?? selectedAssessmentId,
                        r.name,
                        r.email,
                        r.department,
                        r.cadre,
                        r.status,
                        r.scorePct ?? "",
                        r.passed === null ? "" : r.passed ? "PASS" : "FAIL",
                        r.proctoringStatus ?? "",
                        r.violationCount ?? 0,
                        r.submittedAt ?? "",
                      ])
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {locale === "hi"
                      ? "स्कोर CSV निर्यात करें"
                      : "Export Scores CSV"}
                  </span>
                </button>
              </div>
            </div>

            {loadingMonitor ? (
              <p className="text-xs text-slate-500">
                {locale === "hi"
                  ? "निगरानी डेटा लोड हो रहा है..."
                  : "Loading monitoring data..."}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2.5 px-3">
                        {locale === "hi" ? "प्रशिक्षु" : "Trainee"}
                      </th>
                      <th className="py-2.5 px-3">
                        {locale === "hi" ? "प्रभाग" : "Division"}
                      </th>
                      <th className="py-2.5 px-3">
                        {locale === "hi" ? "स्थिति" : "Status"}
                      </th>
                      <th className="py-2.5 px-3">
                        {locale === "hi" ? "अंक" : "Score"}
                      </th>
                      <th className="py-2.5 px-3">
                        {locale === "hi" ? "अखंडता" : "Integrity"}
                      </th>
                      <th className="py-2.5 px-3">
                        {locale === "hi" ? "सबमिट समय" : "Submitted"}
                      </th>
                      <th className="py-2.5 px-3 text-right">
                        {locale === "hi" ? "कार्रवाई" : "Action"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {monitoringRows.map((row) => {
                      const logs = row.violationLogs ?? [];
                      const vCount = row.violationCount ?? 0;
                      const isExpanded = expandedMonitorUserId === row.userId;
                      const logTooltip = logs
                        .map(
                          (l) =>
                            `${new Date(l.timestamp).toLocaleTimeString()} [${l.type}] ${l.message}`
                        )
                        .join("\n");

                      return (
                        <React.Fragment key={row.userId}>
                          <tr>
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
                                {formatEnumLabel(row.status, locale)}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-xs font-bold text-slate-900">
                              {row.scorePct !== null
                                ? `${row.scorePct}% (${row.passed ? "PASS" : "FAIL"})`
                                : "—"}
                              {row.attemptsUsed && row.attemptsUsed > 0 ? (
                                <div className="text-[11px] font-normal text-slate-500">
                                  {row.attemptsUsed}{" "}
                                  {row.attemptsUsed === 1
                                    ? locale === "hi"
                                      ? "प्रयास"
                                      : "attempt"
                                    : locale === "hi"
                                    ? "प्रयास"
                                    : "attempts"}
                                </div>
                              ) : null}
                            </td>
                            <td className="py-2.5 px-3 text-xs">
                              {row.proctoringStatus ? (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    title={logTooltip || undefined}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                      row.proctoringStatus === "AUTO_SUBMITTED"
                                        ? "bg-red-100 text-red-800"
                                        : row.proctoringStatus === "FLAGGED" ||
                                          vCount > 0
                                        ? "bg-amber-100 text-amber-900"
                                        : "bg-emerald-100 text-emerald-800"
                                    }`}
                                  >
                                    {row.proctoringStatus ===
                                    "AUTO_SUBMITTED" ? (
                                      <>
                                        <ShieldAlert className="w-3 h-3" />
                                        <span>
                                          {locale === "hi"
                                            ? "स्वतः सबमिट"
                                            : "Auto-Submitted"}
                                        </span>
                                      </>
                                    ) : row.proctoringStatus === "FLAGGED" ||
                                      vCount > 0 ? (
                                      <>
                                        <AlertTriangle className="w-3 h-3" />
                                        <span>
                                          {locale === "hi"
                                            ? `चिह्नित (${vCount})`
                                            : `Flagged (${vCount})`}
                                        </span>
                                      </>
                                    ) : (
                                      <>
                                        <ShieldCheck className="w-3 h-3" />
                                        <span>
                                          {locale === "hi" ? "स्वच्छ" : "Clean"}
                                        </span>
                                      </>
                                    )}
                                  </span>
                                  {logs.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedMonitorUserId(
                                          isExpanded ? null : row.userId
                                        )
                                      }
                                      className="text-[11px] font-semibold text-[#0c2d57] hover:underline cursor-pointer"
                                    >
                                      {isExpanded
                                        ? locale === "hi"
                                          ? "छिपाएं"
                                          : "Hide"
                                        : locale === "hi"
                                        ? "विवरण"
                                        : "Logs"}
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-xs text-slate-500">
                              {row.submittedAt
                                ? new Date(row.submittedAt).toLocaleString()
                                : "—"}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              {row.status === "SUBMITTED" ? (
                                <button
                                  type="button"
                                  disabled={resettingUserId === row.userId}
                                  onClick={() =>
                                    handleResetTraineeAttempt(row.userId, row.name)
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-300 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>
                                    {locale === "hi"
                                      ? "प्रयास रीसेट"
                                      : "Reset Attempt"}
                                  </span>
                                </button>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                          {isExpanded && logs.length > 0 && (
                            <tr className="bg-slate-50">
                              <td colSpan={7} className="px-3 py-2.5 text-xs">
                                <ul className="space-y-1 text-slate-600">
                                  {logs.map((l, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-start gap-2"
                                    >
                                      <span className="font-mono text-[11px] text-slate-500 shrink-0">
                                        {new Date(
                                          l.timestamp
                                        ).toLocaleTimeString()}
                                      </span>
                                      <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-800 font-mono text-[10px] font-bold shrink-0">
                                        {l.type}
                                      </span>
                                      <span>{l.message}</span>
                                    </li>
                                  ))}
                                </ul>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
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
                  {locale === "hi" ? "परीक्षा शीर्षक" : "Assessment Title"}
                </label>
                <input
                  type="text"
                  required
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  placeholder={
                    locale === "hi"
                      ? "उदा., सप्ताह 2 गंभीर संवहनी तूफान मूल्यांकन"
                      : "e.g., Week 2 Severe Convective Storm Evaluation"
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi" ? "विषय" : "Subject"}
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
                  {locale === "hi" ? "संबंधित पाठ्यक्रम" : "Linked Course"}
                </label>
                <select
                  value={quizCourseId}
                  onChange={(e) => setQuizCourseId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {locale === "hi" ? c.titleHi : c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi" ? "दक्षता क्षेत्र" : "Competency Domain"}
                </label>
                <select
                  value={quizCompId}
                  onChange={(e) => setQuizCompId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {competencies.map((comp) => (
                    <option key={comp.id} value={comp.id}>
                      {comp.code} — {locale === "hi" ? comp.titleHi : comp.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi" ? "अनिवार्य अंतिम तिथि" : "Strict Deadline"}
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
                  {locale === "hi" ? "उत्तीर्ण अंक (%)" : "Passing Score (%)"}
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
                  {locale === "hi" ? "अवधि (मिनट)" : "Duration (Minutes)"}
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

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi" ? "अधिकतम प्रयास (1–5)" : "Max Attempts (1–5)"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={quizMaxAttempts}
                  onChange={(e) =>
                    setQuizMaxAttempts(
                      Math.min(
                        5,
                        Math.max(1, Number.parseInt(e.target.value, 10) || 2)
                      )
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={quizEnableProctoring}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setQuizEnableProctoring(checked);
                    if (!checked) setQuizRequireWebcam(false);
                  }}
                  className="accent-[#0c2d57] w-4 h-4"
                />
                <span>
                  {locale === "hi"
                    ? "एंटी-चीट प्रॉक्टरिंग सक्षम करें (पूर्ण-स्क्रीन व टैब लॉक)"
                    : "Enable Anti-Cheat Proctoring (Fullscreen & Tab Lock)"}
                </span>
              </label>

              <label
                className={`inline-flex items-center gap-2 text-xs font-semibold cursor-pointer ${
                  quizEnableProctoring
                    ? "text-slate-800"
                    : "text-slate-400 cursor-not-allowed"
                }`}
              >
                <input
                  type="checkbox"
                  disabled={!quizEnableProctoring}
                  checked={quizEnableProctoring && quizRequireWebcam}
                  onChange={(e) => setQuizRequireWebcam(e.target.checked)}
                  className="accent-[#0c2d57] w-4 h-4"
                />
                <span>
                  {locale === "hi"
                    ? "ऑन-डिवाइस वेबकैम जांच आवश्यक (MediaPipe)"
                    : "Require On-Device Webcam Check (MediaPipe Edge ML)"}
                </span>
              </label>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-800">
                  {locale === "hi"
                    ? `MCQ प्रश्न (${draftQuestions.length})`
                    : `MCQ Questions (${draftQuestions.length})`}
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
                  <span>{locale === "hi" ? "प्रश्न जोड़ें" : "Add Question"}</span>
                </button>
              </div>

              {draftQuestions.map((q, qIdx) => (
                <div
                  key={qIdx}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0c2d57]">
                      {locale === "hi" ? `प्रश्न ${qIdx + 1}` : `Question ${qIdx + 1}`}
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
                        {locale === "hi" ? "हटाएं" : "Remove"}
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
                    placeholder={
                      locale === "hi"
                        ? "मौसम विज्ञान प्रश्न दर्ज करें..."
                        : "Enter meteorological question prompt..."
                    }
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
                          placeholder={
                            locale === "hi"
                              ? `विकल्प ${optIdx + 1}`
                              : `Option ${optIdx + 1}`
                          }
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
                  ? locale === "hi"
                    ? "प्रकाशित हो रहा है..."
                    : "Publishing..."
                  : locale === "hi"
                  ? "समयबद्ध MCQ परीक्षा प्रकाशित करें"
                  : "Publish Timed MCQ Assessment"}
              </span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: AUTHORED COURSES, COURSE CREATOR & FEEDBACK */}
      {activeTab === "COURSES" && (
        <div className="space-y-6">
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
              {ownCourses.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {locale === "hi"
                    ? "अभी तक कोई पाठ्यक्रम नहीं बनाया गया है।"
                    : "No courses authored yet."}
                </p>
              ) : (
                <div className="space-y-3">
                  {ownCourses.map((c) => {
                    const isRosterOpen = expandedRosterCourseId === c.id;
                    const roster = c.enrollments ?? [];
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl border border-slate-200 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold bg-blue-50 text-[#0c2d57] px-2 py-0.5 rounded">
                                {c.code}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                {c.moduleCount}{" "}
                                {locale === "hi" ? "मॉड्यूल" : "modules"} •{" "}
                                {c.enrollmentCount}{" "}
                                {locale === "hi" ? "प्रशिक्षु" : "trainees"} •{" "}
                                {c.certificatesCount ?? 0}{" "}
                                {locale === "hi" ? "प्रमाणपत्र" : "certs"}
                              </span>
                            </div>
                            <Link
                              href={`/courses/${c.id}`}
                              className="block font-semibold text-sm text-slate-900 hover:text-[#0c2d57] hover:underline mt-1"
                            >
                              {locale === "hi" ? c.titleHi : c.title}
                            </Link>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedRosterCourseId(
                                  isRosterOpen ? null : c.id
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0c2d57] text-xs font-semibold cursor-pointer"
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>
                                {isRosterOpen
                                  ? locale === "hi"
                                    ? "सूची छिपाएं"
                                    : "Hide Roster"
                                  : locale === "hi"
                                  ? "नामांकन सूची"
                                  : "View Roster"}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCourseId(c.id);
                                setEditCourseTitle(c.title);
                                setEditCourseTitleHi(c.titleHi);
                                setEditCourseDesc(c.description ?? "");
                                setEditCourseSubject(c.subject);
                                setEditCourseLevel(c.level);
                                setEditCourseHours(c.durationHours);
                                setEditCoursePublished(c.isPublished ?? true);
                                setAppendModuleTitle("");
                                setAppendModuleUrl("");
                                setAppendModuleBody("");
                              }}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                              title={locale === "hi" ? "पाठ्यक्रम संपादित करें" : "Edit course"}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCourse(c.id, c.code)}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                              title={locale === "hi" ? "पाठ्यक्रम हटाएं" : "Delete course"}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isRosterOpen && (
                          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2">
                            <div className="flex items-center justify-between text-xs font-bold text-[#0c2d57]">
                              <span>
                                {locale === "hi"
                                  ? "नामांकित प्रशिक्षु प्रगति"
                                  : "Enrolled Trainee Roster"}
                              </span>
                              <span className="text-emerald-700">
                                {c.certificatesCount ?? 0}{" "}
                                {locale === "hi"
                                  ? "प्रमाणपत्र जारी"
                                  : "certificates issued"}
                              </span>
                            </div>
                            {roster.length === 0 ? (
                              <p className="text-xs text-slate-500">
                                {locale === "hi"
                                  ? "अभी तक कोई प्रशिक्षु नामांकित नहीं है।"
                                  : "No trainees enrolled yet."}
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {roster.map((enr) => (
                                  <div
                                    key={enr.userId}
                                    className="bg-white rounded-lg border border-slate-200 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                                  >
                                    <div className="min-w-0">
                                      <div className="font-semibold text-slate-900">
                                        {locale === "hi" && enr.nameHi
                                          ? enr.nameHi
                                          : enr.name}
                                      </div>
                                      <div className="text-[11px] text-slate-500 truncate">
                                        {enr.email} • {enr.department}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                                        <div
                                          className="h-full bg-[#15803d]"
                                          style={{ width: `${enr.progressPct}%` }}
                                        />
                                      </div>
                                      <span className="font-bold text-slate-800 w-9 text-right">
                                        {enr.progressPct}%
                                      </span>
                                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                                        {formatEnumLabel(enr.status, locale)}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {editingCourseId && (
                    <form
                      onSubmit={handleSaveCourseEdit}
                      className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-xs uppercase text-[#0c2d57]">
                          {locale === "hi"
                            ? "पाठ्यक्रम विवरण संपादित करें"
                            : "Edit Course & Append Module"}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setEditingCourseId(null)}
                          className="text-xs text-slate-500 hover:underline cursor-pointer"
                        >
                          {locale === "hi" ? "रद्द करें" : "Cancel"}
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          value={editCourseTitle}
                          onChange={(e) => setEditCourseTitle(e.target.value)}
                          placeholder={locale === "hi" ? "शीर्षक" : "Title"}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                        />
                        <input
                          type="text"
                          value={editCourseTitleHi}
                          onChange={(e) => setEditCourseTitleHi(e.target.value)}
                          placeholder={
                            locale === "hi" ? "हिंदी शीर्षक" : "Title (Hindi)"
                          }
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                        />
                        <select
                          value={editCourseSubject}
                          onChange={(e) => setEditCourseSubject(e.target.value)}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                        >
                          {IMD_SUBJECTS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={editCourseLevel}
                            onChange={(e) => setEditCourseLevel(e.target.value)}
                            placeholder="Level"
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                          />
                          <input
                            type="number"
                            step="0.5"
                            min={0.5}
                            value={editCourseHours}
                            onChange={(e) =>
                              setEditCourseHours(
                                Number.parseFloat(e.target.value) || 4
                              )
                            }
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                          />
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        required
                        value={editCourseDesc}
                        onChange={(e) => setEditCourseDesc(e.target.value)}
                        placeholder={locale === "hi" ? "विवरण" : "Description"}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                      />
                      <div className="border-t border-slate-200 pt-2.5 space-y-2">
                        <div className="text-[11px] font-bold text-slate-600">
                          {locale === "hi"
                            ? "वैकल्पिक: नया मॉड्यूल जोड़ें"
                            : "Optional: Append New Module"}
                        </div>
                        <div className="grid sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={appendModuleTitle}
                            onChange={(e) => setAppendModuleTitle(e.target.value)}
                            placeholder={
                              locale === "hi" ? "मॉड्यूल शीर्षक" : "Module title"
                            }
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                          />
                          <select
                            value={appendModuleType}
                            onChange={(e) =>
                              setAppendModuleType(
                                e.target.value as DraftModule["contentType"]
                              )
                            }
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                          >
                            <option value="READING">
                              {formatEnumLabel("READING", locale)}
                            </option>
                            <option value="VIDEO">
                              {formatEnumLabel("VIDEO", locale)}
                            </option>
                            <option value="PPT">
                              {formatEnumLabel("PPT", locale)}
                            </option>
                            <option value="PDF">
                              {formatEnumLabel("PDF", locale)}
                            </option>
                          </select>
                          <input
                            type="text"
                            value={appendModuleUrl}
                            onChange={(e) => setAppendModuleUrl(e.target.value)}
                            placeholder="https://... (optional)"
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={appendModuleBody}
                          onChange={(e) => setAppendModuleBody(e.target.value)}
                          placeholder={
                            locale === "hi"
                              ? "नए मॉड्यूल की सामग्री..."
                              : "Module lesson notes / summary..."
                          }
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editCoursePublished}
                            onChange={(e) =>
                              setEditCoursePublished(e.target.checked)
                            }
                          />
                          <span>
                            {locale === "hi" ? "प्रकाशित" : "Published"}
                          </span>
                        </label>
                        <button
                          type="submit"
                          disabled={savingCourseEdit}
                          className="px-4 py-1.5 rounded-lg bg-[#0c2d57] hover:bg-[#133e75] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {savingCourseEdit
                            ? locale === "hi"
                              ? "सहेज रहा है..."
                              : "Saving..."
                            : locale === "hi"
                            ? "पाठ्यक्रम सहेजें"
                            : "Save Course Changes"}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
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
                  {user.profile.rating.toFixed(1)}{" "}
                  {locale === "hi" ? "औसत" : "avg"}
                </span>
              </div>

              {feedbacks.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {locale === "hi"
                    ? "अभी तक कोई प्रतिक्रिया प्राप्त नहीं हुई है।"
                    : "No trainee feedback received yet."}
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

          {/* Create New IMD Course & Modules Form */}
          <form
            onSubmit={handleCreateCourse}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-2 text-[#0c2d57]">
              <BookOpen className="w-5 h-5 text-[#ea580c]" />
              <h2 className="font-bold text-base">
                {locale === "hi"
                  ? "नया आईएमडी पाठ्यक्रम एवं मॉड्यूल बनाएं"
                  : "Create New IMD Course & Modules"}
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi" ? "पाठ्यक्रम कोड" : "Course Code"}
                </label>
                <input
                  type="text"
                  required
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                  placeholder="e.g., IMD-305"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi"
                    ? "पाठ्यक्रम शीर्षक (अंग्रेज़ी)"
                    : "Course Title (English)"}
                </label>
                <input
                  type="text"
                  required
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder={
                    locale === "hi"
                      ? "उदा., तटीय AWS डेटा आत्मसात"
                      : "e.g., Coastal AWS Telemetry & Flood Nowcasting"
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi"
                    ? "पाठ्यक्रम शीर्षक (हिंदी — वैकल्पिक)"
                    : "Course Title (Hindi — optional)"}
                </label>
                <input
                  type="text"
                  value={courseTitleHi}
                  onChange={(e) => setCourseTitleHi(e.target.value)}
                  placeholder="हिंदी शीर्षक (वैकल्पिक)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi" ? "आईएमडी विषय" : "Subject"}
                </label>
                <select
                  value={courseSubject}
                  onChange={(e) => setCourseSubject(e.target.value)}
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
                  {locale === "hi" ? "दक्षता क्षेत्र" : "Competency Domain"}
                </label>
                <select
                  value={courseCompId}
                  onChange={(e) => setCourseCompId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">
                    {locale === "hi" ? "कोई विशिष्ट दक्षता नहीं" : "General IMD Track"}
                  </option>
                  {competencies.map((comp) => (
                    <option key={comp.id} value={comp.id}>
                      {comp.code} — {locale === "hi" ? comp.titleHi : comp.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi" ? "स्तर" : "Level"}
                </label>
                <select
                  value={courseLevel}
                  onChange={(e) => setCourseLevel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="Beginner">
                    {locale === "hi" ? "प्रारंभिक (Beginner)" : "Beginner"}
                  </option>
                  <option value="Intermediate">
                    {locale === "hi" ? "मध्यम (Intermediate)" : "Intermediate"}
                  </option>
                  <option value="Advanced">
                    {locale === "hi" ? "उन्नत (Advanced)" : "Advanced"}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi" ? "अवधि (घंटे)" : "Duration (Hours)"}
                </label>
                <input
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={courseHours}
                  onChange={(e) =>
                    setCourseHours(Number.parseFloat(e.target.value) || 4)
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi" ? "पाठ्यक्रम विवरण" : "Course Description"}
                </label>
                <textarea
                  required
                  rows={2}
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                  placeholder={
                    locale === "hi"
                      ? "पाठ्यक्रम के उद्देश्य और सीखने के परिणाम..."
                      : "Outline operational objectives and trainee outcomes..."
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-800">
                  {locale === "hi"
                    ? `पाठ्यक्रम मॉड्यूल (${draftModules.length})`
                    : `Course Modules (${draftModules.length})`}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setDraftModules((prev) => [
                      ...prev,
                      {
                        title: "",
                        contentType: "READING",
                        contentUrl: "",
                        body: "",
                        durationMin: 25,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{locale === "hi" ? "मॉड्यूल जोड़ें" : "Add Module"}</span>
                </button>
              </div>

              {draftModules.map((mod, mIdx) => (
                <div
                  key={mIdx}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0c2d57]">
                      {locale === "hi" ? `मॉड्यूल ${mIdx + 1}` : `Module ${mIdx + 1}`}
                    </span>
                    {draftModules.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraftModules((prev) =>
                            prev.filter((_, i) => i !== mIdx)
                          )
                        }
                        className="text-xs text-red-600 hover:underline cursor-pointer"
                      >
                        {locale === "hi" ? "हटाएं" : "Remove"}
                      </button>
                    )}
                  </div>

                  <div className="grid sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-6">
                      <input
                        type="text"
                        required
                        value={mod.title}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftModules((prev) =>
                            prev.map((item, i) =>
                              i === mIdx ? { ...item, title: val } : item
                            )
                          );
                        }}
                        placeholder={
                          locale === "hi" ? "मॉड्यूल शीर्षक..." : "Module title..."
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <select
                        value={mod.contentType}
                        onChange={(e) => {
                          const val = e.target.value as DraftModule["contentType"];
                          setDraftModules((prev) =>
                            prev.map((item, i) =>
                              i === mIdx ? { ...item, contentType: val } : item
                            )
                          );
                        }}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="READING">
                          {formatEnumLabel("READING", locale)}
                        </option>
                        <option value="VIDEO">
                          {formatEnumLabel("VIDEO", locale)}
                        </option>
                        <option value="PPT">
                          {formatEnumLabel("PPT", locale)}
                        </option>
                        <option value="PDF">
                          {formatEnumLabel("PDF", locale)}
                        </option>
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <input
                        type="number"
                        min={5}
                        value={mod.durationMin}
                        onChange={(e) => {
                          const val = Number.parseInt(e.target.value, 10) || 20;
                          setDraftModules((prev) =>
                            prev.map((item, i) =>
                              i === mIdx ? { ...item, durationMin: val } : item
                            )
                          );
                        }}
                        placeholder="Min"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={mod.contentUrl}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftModules((prev) =>
                          prev.map((item, i) =>
                            i === mIdx ? { ...item, contentUrl: val } : item
                          )
                        );
                      }}
                      placeholder={
                        locale === "hi"
                          ? "वैकल्पिक वीडियो / PDF URL या फ़ाइल अपलोड करें"
                          : "Optional Video / PPT / PDF URL or upload file"
                      }
                      className="flex-1 min-w-[200px] rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-[#0c2d57] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingModIdx === mIdx
                          ? locale === "hi"
                            ? "अपलोड..."
                            : "Uploading..."
                          : locale === "hi"
                          ? "फ़ाइल संलग्न करें"
                          : "Attach File"}
                      </span>
                      <input
                        type="file"
                        accept=".mp4,.webm,.pdf,.ppt,.pptx,.doc,.docx"
                        onChange={(e) => handleModuleUpload(mIdx, e)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <textarea
                    required
                    rows={2}
                    value={mod.body}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraftModules((prev) =>
                        prev.map((item, i) =>
                          i === mIdx ? { ...item, body: val } : item
                        )
                      );
                    }}
                    placeholder={
                      locale === "hi"
                        ? "मॉड्यूल पठन सामग्री और SOP विवरण..."
                        : "Module reading notes, SOP steps, or lecture summary..."
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  />
                </div>
              ))}
            </div>

            {courseMsg && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  courseMsg.type === "ok"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-red-50 border-red-200 text-red-700"
                }`}
              >
                {courseMsg.text}
              </div>
            )}

            <button
              type="submit"
              disabled={creatingCourse}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <BookOpen className="w-4 h-4" />
              <span>
                {creatingCourse
                  ? locale === "hi"
                    ? "प्रकाशित हो रहा है..."
                    : "Publishing Course..."
                  : locale === "hi"
                  ? "नया पाठ्यक्रम प्रकाशित करें"
                  : "Publish Course & Modules"}
              </span>
            </button>
          </form>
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
                {locale === "hi" ? "अनुभव (वर्ष)" : "Years of Experience"}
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
              {locale === "hi"
                ? "विषय विशेषज्ञता टैग (अल्पविराम से अलग — दक्षता मानचित्रण हेतु)"
                : "Subject Expertise Tags (Comma-separated — powers Competency Mapping)"}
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
              {locale === "hi" ? "परिचय (अंग्रेज़ी)" : "Bio (English)"}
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
              {locale === "hi" ? "परिचय (हिंदी)" : "Bio (Hindi)"}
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
            {savingProfile
              ? locale === "hi"
                ? "सहेजा जा रहा है..."
                : "Saving..."
              : locale === "hi"
              ? "प्रशिक्षक प्रोफ़ाइल सहेजें"
              : "Save Trainer Profile"}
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
