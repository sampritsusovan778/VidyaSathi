"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { WebcamProctor } from "./WebcamProctor";
import { downloadCsvFile } from "@/lib/csv";
import { formatEnumLabel } from "@/lib/format";
import type { CompetencyStatus, RecommendedCourse } from "@/lib/competency";

export interface ViolationLogEntry {
  timestamp: string;
  type: string;
  message: string;
}

interface QuestionItem {
  id: string;
  orderIndex: number;
  prompt: string;
  promptHi: string;
  options: string[];
  optionsHi: string[];
  competencyTitle: string | null;
  competencyTitleHi: string | null;
  correctIndex: number | null;
  explanation: string | null;
  optionOrder?: number[];
}

interface SubmissionData {
  id: string;
  scorePct: number;
  passed: boolean;
  answers: Record<string, number>;
  submittedAt: string;
  violationCount?: number;
  proctoringStatus?: string;
  autoSubmitted?: boolean;
  webcamActive?: boolean;
  violationLogs?: ViolationLogEntry[];
}

const MAX_STRIKES = 3;

type PrivacyShieldReason =
  | "WINDOW_BLUR"
  | "TAB_SWITCH"
  | "FULLSCREEN_EXIT"
  | "PRINT_SCREEN"
  | "PRINT_ATTEMPT";

function createSeededRng(seedStr: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function withDefaultOptionOrder(items: QuestionItem[]): QuestionItem[] {
  return items.map((q) => ({
    ...q,
    optionOrder: q.options.map((_, idx) => idx),
  }));
}

function buildShuffledQuestions(
  items: QuestionItem[],
  seedStr: string
): QuestionItem[] {
  const rng = createSeededRng(seedStr);
  const shuffledQs = shuffleWithRng(items, rng);
  return shuffledQs.map((q) => ({
    ...q,
    optionOrder: shuffleWithRng(
      q.options.map((_, idx) => idx),
      rng
    ),
  }));
}

export function AssessmentPlayerClient({
  userRole,
  assessment,
  initialSubmission,
  monitoring,
}: {
  userRole: "TRAINEE" | "TRAINER" | "ADMIN";
  assessment: {
    id: string;
    title: string;
    titleHi: string;
    subject: string;
    subjectHi: string;
    description: string;
    isBaseline: boolean;
    passingScore: number;
    durationMin: number;
    deadline: string | null;
    isExpired: boolean;
    enableProctoring: boolean;
    requireWebcam: boolean;
    maxAttempts: number;
    attemptsUsed: number;
    courseId: string | null;
    courseTitle: string | null;
    courseTitleHi: string | null;
    questions: QuestionItem[];
  };
  initialSubmission: SubmissionData | null;
  monitoring: Array<{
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
    proctoringStatus: string | null;
    violationCount: number;
    autoSubmitted: boolean;
    webcamActive: boolean;
    violationLogs: ViolationLogEntry[];
  }>;
}) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [monitoringRows, setMonitoringRows] = useState(monitoring);
  const [resettingUserId, setResettingUserId] = useState<string | null>(null);
  const isProctored = userRole === "TRAINEE";
  const shouldRunWebcam = isProctored && assessment.requireWebcam;

  const [attemptsUsed, setAttemptsUsed] = useState(assessment.attemptsUsed);
  const [answers, setAnswers] = useState<Record<string, number>>(
    initialSubmission?.answers ?? {}
  );
  const [submission, setSubmission] = useState<SubmissionData | null>(
    initialSubmission
  );
  const [questions, setQuestions] = useState<QuestionItem[]>(() =>
    withDefaultOptionOrder(assessment.questions)
  );
  const [examStarted, setExamStarted] = useState<boolean>(
    !isProctored || Boolean(initialSubmission)
  );
  const [competencyResult, setCompetencyResult] = useState<{
    competencies: CompetencyStatus[];
    recommendations: RecommendedCourse[];
  } | null>(null);
  const [issuedCertCode, setIssuedCertCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(
    assessment.durationMin * 60
  );

  // Proctoring state (kept in React state + refs with zero mid-exam network calls)
  const [violationCount, setViolationCount] = useState(0);
  const [warningBanner, setWarningBanner] = useState<string | null>(null);
  const [privacyShieldReason, setPrivacyShieldReason] =
    useState<PrivacyShieldReason | null>(null);
  const [expandedRowUserId, setExpandedRowUserId] = useState<string | null>(
    null
  );

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const autoSubmittedRef = useRef(false);
  const submittingRef = useRef(false);
  const examActiveRef = useRef(false);
  const examStartedAtRef = useRef(0);
  const strikesRef = useRef(0);
  const violationLogsRef = useRef<ViolationLogEntry[]>([]);
  const webcamActiveRef = useRef(false);
  const lastStrikeAtRef = useRef(0);
  const wasFullscreenRef = useRef(false);
  const isEndingExamRef = useRef(false);

  const backHref =
    userRole === "ADMIN"
      ? "/admin"
      : userRole === "TRAINER"
      ? "/trainer"
      : "/trainee";

  const attemptsExhausted =
    userRole === "TRAINEE" &&
    !assessment.isBaseline &&
    attemptsUsed >= assessment.maxAttempts;

  const canAttempt =
    userRole === "TRAINEE" &&
    !assessment.isExpired &&
    !attemptsExhausted &&
    !submission &&
    examStarted;

  const proctoringLive = isProctored && canAttempt && !submitting;

  const submitAssessment = useCallback(
    async (
      answersPayload: Record<string, number>,
      isViolationAutoSubmit = false
    ) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      examActiveRef.current = false;
      isEndingExamRef.current = true;
      setPrivacyShieldReason(null);
      setError(null);
      setSubmitting(true);

      if (typeof document !== "undefined" && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }

      try {
        const res = await fetch(`/api/assessments/${assessment.id}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answers: answersPayload,
            violationCount: strikesRef.current,
            violationLogs: violationLogsRef.current,
            autoSubmitted: isViolationAutoSubmit,
            webcamActive: webcamActiveRef.current,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Failed to submit assessment.");
          return;
        }

        if (typeof data.attemptsUsed === "number") {
          setAttemptsUsed(data.attemptsUsed);
        } else {
          setAttemptsUsed((prev) => prev + 1);
        }

        setSubmission({
          id: data.submission.id,
          scorePct: data.submission.scorePct,
          passed: data.submission.passed,
          answers: answersPayload,
          submittedAt: data.submission.submittedAt,
          violationCount: data.submission.violationCount ?? strikesRef.current,
          proctoringStatus:
            data.submission.proctoringStatus ??
            (isViolationAutoSubmit
              ? "AUTO_SUBMITTED"
              : strikesRef.current > 0
              ? "FLAGGED"
              : "CLEAN"),
          autoSubmitted: Boolean(
            data.submission.autoSubmitted ?? isViolationAutoSubmit
          ),
          webcamActive: Boolean(
            data.submission.webcamActive ?? webcamActiveRef.current
          ),
          violationLogs:
            data.submission.violationLogs ?? violationLogsRef.current,
        });

        const reviewMap = new Map<
          string,
          { correctIndex: number | null; explanation: string | null }
        >(
          (data.review || []).map(
            (r: {
              questionId: string;
              correctIndex: number | null;
              explanation: string | null;
            }) => [r.questionId, r]
          )
        );

        setQuestions((prev) =>
          prev.map((q) => {
            const r = reviewMap.get(q.id);
            return r
              ? {
                  ...q,
                  correctIndex: r.correctIndex,
                  explanation: r.explanation,
                }
              : q;
          })
        );

        if (assessment.isBaseline && data.competencyProfile) {
          setCompetencyResult({
            competencies: data.competencyProfile.competencies,
            recommendations: data.competencyProfile.recommendations,
          });
        }
        if (data.certificate?.certificateCode) {
          setIssuedCertCode(data.certificate.certificateCode);
        }
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [assessment.id, assessment.isBaseline]
  );

  const submitAssessmentRef = useRef(submitAssessment);
  submitAssessmentRef.current = submitAssessment;

  const registerStrike = useCallback(
    (type: string, message: string, isBrowserStrike = false) => {
      if (
        !examActiveRef.current ||
        autoSubmittedRef.current ||
        submittingRef.current
      ) {
        return;
      }

      if (isBrowserStrike) {
        const now = Date.now();
        if (type === "WINDOW_BLUR" && now - examStartedAtRef.current < 1200) {
          return;
        }
        if (now - lastStrikeAtRef.current < 1500) {
          return;
        }
        lastStrikeAtRef.current = now;
      }

      const nextCount = strikesRef.current + 1;
      strikesRef.current = nextCount;
      const entry: ViolationLogEntry = {
        timestamp: new Date().toISOString(),
        type,
        message,
      };
      violationLogsRef.current = [...violationLogsRef.current, entry];

      setViolationCount(nextCount);
      setWarningBanner(
        localeRef.current === "hi"
          ? `अखंडता चेतावनी ${nextCount} / ${MAX_STRIKES}: ${message}`
          : `Integrity Strike ${nextCount} / ${MAX_STRIKES}: ${message}`
      );

      if (nextCount >= MAX_STRIKES) {
        autoSubmittedRef.current = true;
        examActiveRef.current = false;
        void submitAssessmentRef.current(answersRef.current, true);
      }
    },
    []
  );

  const registerStrikeRef = useRef(registerStrike);
  registerStrikeRef.current = registerStrike;

  const logProctorInfo = useCallback((type: string, message: string) => {
    const entry: ViolationLogEntry = {
      timestamp: new Date().toISOString(),
      type,
      message,
    };
    violationLogsRef.current = [...violationLogsRef.current, entry];
  }, []);

  // Countdown timer
  useEffect(() => {
    if (!canAttempt) return;
    autoSubmittedRef.current = false;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (!autoSubmittedRef.current && !submittingRef.current) {
            autoSubmittedRef.current = true;
            void submitAssessment(answersRef.current, false);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [canAttempt, submitAssessment]);

  // Browser Lock listeners during active proctored exam (uses refs to avoid stale closures)
  useEffect(() => {
    if (!proctoringLive) {
      setPrivacyShieldReason(null);
      return;
    }

    examActiveRef.current = true;
    wasFullscreenRef.current = Boolean(document.fullscreenElement);

    const preventAction = (e: Event) => {
      e.preventDefault();
    };

    const triggerScreenCaptureShield = (reason: "PRINT_SCREEN" | "PRINT_ATTEMPT", msg: string) => {
      setPrivacyShieldReason(reason);
      registerStrikeRef.current(
        reason === "PRINT_ATTEMPT" ? "PRINT_ATTEMPT" : "SCREEN_CAPTURE_ATTEMPT",
        msg,
        true
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        ((e.ctrlKey || e.metaKey) && (key === "c" || key === "v" || key === "x")) ||
        e.key === "F12"
      ) {
        e.preventDefault();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && key === "p") {
        e.preventDefault();
        triggerScreenCaptureShield(
          "PRINT_ATTEMPT",
          "Print / PDF export shortcut blocked during exam."
        );
        return;
      }

      if (
        e.key === "PrintScreen" ||
        (e.metaKey && e.shiftKey && (key === "s" || key === "3" || key === "4" || key === "5"))
      ) {
        e.preventDefault();
        triggerScreenCaptureShield(
          "PRINT_SCREEN",
          "Screen capture shortcut detected during exam."
        );
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        e.preventDefault();
        triggerScreenCaptureShield(
          "PRINT_SCREEN",
          "PrintScreen key detected during exam."
        );
      }
    };

    const handleVisibilityChange = () => {
      if (isEndingExamRef.current) return;
      if (document.hidden) {
        setPrivacyShieldReason("TAB_SWITCH");
        registerStrikeRef.current(
          "TAB_SWITCH",
          "Switched browser tab or minimized window during exam.",
          true
        );
      } else if (document.hasFocus()) {
        setPrivacyShieldReason((prev) =>
          prev === "TAB_SWITCH" || prev === "WINDOW_BLUR" ? null : prev
        );
      }
    };

    const handleWindowBlur = () => {
      if (isEndingExamRef.current) return;
      setPrivacyShieldReason((prev) => prev ?? "WINDOW_BLUR");
      registerStrikeRef.current(
        "WINDOW_BLUR",
        "Exam window lost focus during active attempt.",
        true
      );
    };

    const handleWindowFocus = () => {
      if (!document.hidden) {
        setPrivacyShieldReason((prev) =>
          prev === "WINDOW_BLUR" || prev === "TAB_SWITCH" ? null : prev
        );
      }
    };

    const handleFullscreenChange = () => {
      const currentlyFullscreen = Boolean(document.fullscreenElement);
      if (currentlyFullscreen) {
        wasFullscreenRef.current = true;
        setPrivacyShieldReason((prev) =>
          prev === "FULLSCREEN_EXIT" ? null : prev
        );
        return;
      }
      if (wasFullscreenRef.current && !isEndingExamRef.current) {
        wasFullscreenRef.current = false;
        setPrivacyShieldReason("FULLSCREEN_EXIT");
        registerStrikeRef.current(
          "FULLSCREEN_EXIT",
          "Exited fullscreen mode before completing the exam.",
          true
        );
      }
    };

    const handleBeforePrint = () => {
      if (isEndingExamRef.current) return;
      triggerScreenCaptureShield(
        "PRINT_ATTEMPT",
        "Print / PDF export attempt detected during exam."
      );
    };

    document.addEventListener("contextmenu", preventAction);
    document.addEventListener("copy", preventAction);
    document.addEventListener("cut", preventAction);
    document.addEventListener("paste", preventAction);
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);
    window.addEventListener("beforeprint", handleBeforePrint);
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("contextmenu", preventAction);
      document.removeEventListener("copy", preventAction);
      document.removeEventListener("cut", preventAction);
      document.removeEventListener("paste", preventAction);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("keyup", handleKeyUp);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
      window.removeEventListener("beforeprint", handleBeforePrint);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      setPrivacyShieldReason(null);
    };
  }, [proctoringLive]);

  // Ensure fullscreen is exited and active flag cleared if component unmounts
  useEffect(() => {
    return () => {
      examActiveRef.current = false;
      isEndingExamRef.current = true;
      if (typeof document !== "undefined" && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  const handleStartProctoredExam = () => {
    isEndingExamRef.current = false;
    autoSubmittedRef.current = false;
    examActiveRef.current = true;
    examStartedAtRef.current = Date.now();
    strikesRef.current = 0;
    violationLogsRef.current = [];
    webcamActiveRef.current = false;
    lastStrikeAtRef.current = 0;
    setViolationCount(0);
    setWarningBanner(null);
    setPrivacyShieldReason(null);
    setAnswers({});
    setSecondsLeft(assessment.durationMin * 60);
    setQuestions(
      buildShuffledQuestions(
        assessment.questions.map((q) => ({
          ...q,
          correctIndex: null,
          explanation: null,
        })),
        `${assessment.id}-attempt-${attemptsUsed + 1}`
      )
    );

    if (typeof document !== "undefined" && document.documentElement.requestFullscreen) {
      document.documentElement
        .requestFullscreen()
        .then(() => {
          wasFullscreenRef.current = true;
        })
        .catch(() => {});
    }

    setExamStarted(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAssessment(answers, false);
  };

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const renderIntegrityBadge = (
    proctoringStatus: string | null | undefined,
    vCount: number
  ) => {
    if (!proctoringStatus) {
      return <span className="text-xs text-slate-400">—</span>;
    }
    if (proctoringStatus === "AUTO_SUBMITTED") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>{locale === "hi" ? "स्वतः सबमिट" : "AUTO-SUBMITTED"}</span>
        </span>
      );
    }
    if (proctoringStatus === "FLAGGED" || vCount > 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>
            {locale === "hi"
              ? `चेतावनी (${vCount})`
              : `FLAGGED (${vCount} ${vCount === 1 ? "warning" : "warnings"})`}
          </span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
        <ShieldCheck className="w-3.5 h-3.5" />
        <span>{locale === "hi" ? "स्वच्छ" : "CLEAN"}</span>
      </span>
    );
  };

  const handleResetAttempt = async (traineeId: string, traineeName: string) => {
    const ok = window.confirm(
      locale === "hi"
        ? `क्या आप ${traineeName} का नवीनतम प्रयास रीसेट करना चाहते हैं?`
        : `Reset latest submission attempt for ${traineeName} so they can retry?`
    );
    if (!ok) return;
    setResettingUserId(traineeId);
    try {
      const res = await fetch(
        `/api/assessments/${assessment.id}?resetUserId=${encodeURIComponent(
          traineeId
        )}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const refreshed = await fetch(`/api/assessments/${assessment.id}`);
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

  const canRetake =
    !assessment.isExpired &&
    userRole === "TRAINEE" &&
    (assessment.isBaseline || attemptsUsed < assessment.maxAttempts);

  return (
    <div
      className={`max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 ${
        proctoringLive ? "select-none" : ""
      }`}
    >
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0c2d57] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>
          {locale === "hi" ? "कार्यक्षेत्र पर वापस जाएं" : "Back to Workspace"}
        </span>
      </Link>

      {/* Assessment Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {assessment.isBaseline && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                {locale === "hi" ? "भूमिका-आधारित आधारभूत" : "COMPETENCY BASELINE"}
              </span>
            )}
            <span className="px-2.5 py-0.5 rounded bg-blue-50 text-[#0c2d57] text-xs font-bold">
              {locale === "hi" ? assessment.subjectHi : assessment.subject}
            </span>
            {isProctored && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-bold">
                <Eye className="w-3.5 h-3.5" />
                <span>
                  {locale === "hi" ? "प्रॉक्टर्ड परीक्षा" : "AI PROCTORED"}
                </span>
              </span>
            )}
            {userRole === "TRAINEE" && !assessment.isBaseline && (
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                {locale === "hi"
                  ? `प्रयास ${attemptsUsed} / ${assessment.maxAttempts}`
                  : `Attempts: ${attemptsUsed} / ${assessment.maxAttempts}`}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600">
            {canAttempt ? (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-xs font-bold ${
                  secondsLeft < 60
                    ? "bg-red-100 text-red-700 border border-red-300 animate-pulse"
                    : "bg-blue-50 text-[#0c2d57] border border-blue-200"
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{formatTimer(secondsLeft)}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#0c2d57]" />
                {assessment.durationMin} {locale === "hi" ? "मिनट" : "min"}
              </span>
            )}
            <span>
              {locale === "hi" ? "उत्तीर्ण अंक" : "Pass"} ≥ {assessment.passingScore}%
            </span>
            {assessment.deadline && (
              <span
                className={`inline-flex items-center gap-1 ${
                  assessment.isExpired ? "text-red-700" : "text-[#ea580c]"
                }`}
              >
                <CalendarClock className="w-3.5 h-3.5" />
                {new Date(assessment.deadline).toLocaleString(
                  locale === "hi" ? "hi-IN" : "en-IN",
                  {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }
                )}
              </span>
            )}
          </div>
        </div>

        <h1 className="text-2xl font-bold text-[#0c2d57]">
          {locale === "hi" ? assessment.titleHi : assessment.title}
        </h1>
        <p className="text-sm text-slate-600">{assessment.description}</p>
      </div>

      {/* Prominent Integrity Strike Warning Banner */}
      {proctoringLive && warningBanner && (
        <div className="rounded-2xl bg-red-50 border-2 border-red-400 px-5 py-4 flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-6 h-6 text-red-700 shrink-0" />
            <div>
              <div className="font-extrabold text-sm text-red-900">
                {warningBanner}
              </div>
              <div className="text-xs text-red-700 mt-0.5">
                {locale === "hi"
                  ? "तीसरी अखंडता चेतावनी पर परीक्षा स्वतः सबमिट हो जाएगी।"
                  : "Reaching Strike 3 will immediately auto-submit your current answers."}
              </div>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-red-700 text-white font-mono text-xs font-bold shrink-0">
            {violationCount} / {MAX_STRIKES}
          </span>
        </div>
      )}

      {/* Strict Deadline Expired Banner */}
      {assessment.isExpired && userRole === "TRAINEE" && !submission && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-6 flex items-start gap-3">
          <Lock className="w-6 h-6 text-red-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-bold text-base text-red-900">
              {locale === "hi"
                ? "अंतिम तिथि समाप्त — मूल्यांकन लॉक है"
                : "Submission Locked — Deadline Expired"}
            </h2>
            <p className="text-sm text-red-700 mt-1">
              {locale === "hi"
                ? "इस विषय-वार परीक्षा की समय सीमा समाप्त हो चुकी है। नई परीक्षा या विस्तार के लिए अपने प्रशिक्षक से संपर्क करें।"
                : "This timed subject-wise assessment has passed its strict submission deadline and is automatically locked."}
            </p>
          </div>
        </div>
      )}

      {/* Max Attempts Exhausted Banner */}
      {attemptsExhausted && !assessment.isExpired && !submission && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-6 flex items-start gap-3">
          <Lock className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-bold text-base text-amber-900">
              {locale === "hi"
                ? "अधिकतम प्रयास पूर्ण — मूल्यांकन लॉक है"
                : "Maximum Attempts Reached"}
            </h2>
            <p className="text-sm text-amber-800 mt-1">
              {locale === "hi"
                ? `आपने इस परीक्षा के सभी ${assessment.maxAttempts} निर्धारित प्रयास उपयोग कर लिए हैं।`
                : `You have used all ${assessment.maxAttempts} allowed attempts for this assessment.`}
            </p>
          </div>
        </div>
      )}

      {/* Auto-Submitted Notice */}
      {submission?.autoSubmitted && (
        <div className="rounded-2xl bg-red-50 border-2 border-red-400 p-5 flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-red-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-bold text-base text-red-900">
              {locale === "hi"
                ? "प्रॉक्टरिंग उल्लंघनों के कारण स्वतः सबमिट किया गया"
                : "Auto-Submitted Due to Proctoring Violations"}
            </h2>
            <p className="text-xs text-red-800 mt-1">
              {locale === "hi"
                ? "3 प्रॉक्टरिंग चेतावनियां दर्ज होने के बाद आपके वर्तमान उत्तर स्वतः सबमिट कर दिए गए और प्रशिक्षक के डैशबोर्ड में लॉग किए गए।"
                : "Your current answers were automatically submitted after reaching 3 proctoring strikes and logged for Trainer/Admin review."}
            </p>
          </div>
        </div>
      )}

      {/* Result Banner */}
      {submission && (
        <div
          className={`rounded-2xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            submission.passed
              ? "bg-emerald-50 border-emerald-200"
              : "bg-amber-50 border-amber-200"
          }`}
        >
          <div className="flex items-start gap-3">
            {submission.passed ? (
              <CheckCircle2 className="w-7 h-7 text-emerald-700 shrink-0" />
            ) : (
              <AlertTriangle className="w-7 h-7 text-amber-700 shrink-0" />
            )}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-lg font-extrabold text-slate-900">
                <span>
                  {locale === "hi" ? "आपका स्कोर:" : "Your Score:"}{" "}
                  {submission.scorePct}%{" "}
                  <span className="text-sm font-bold">
                    ({submission.passed ? "PASSED" : "NEEDS IMPROVEMENT"})
                  </span>
                </span>
                {(!assessment.isBaseline && assessment.enableProctoring) ||
                submission.proctoringStatus === "FLAGGED" ||
                submission.proctoringStatus === "AUTO_SUBMITTED" ? (
                  renderIntegrityBadge(
                    submission.proctoringStatus ?? "CLEAN",
                    submission.violationCount ?? 0
                  )
                ) : null}
              </div>
              <div className="text-xs text-slate-600">
                {locale === "hi" ? "सबमिट समय:" : "Submitted:"}{" "}
                {new Date(submission.submittedAt).toLocaleString()}
                {!assessment.isBaseline && (
                  <span className="ml-2 font-semibold">
                    •{" "}
                    {locale === "hi"
                      ? `प्रयास ${attemptsUsed} / ${assessment.maxAttempts}`
                      : `Attempt ${attemptsUsed} of ${assessment.maxAttempts}`}
                  </span>
                )}
              </div>
              {!assessment.isBaseline &&
                !submission.passed &&
                attemptsUsed < assessment.maxAttempts &&
                !assessment.isExpired && (
                  <div className="text-xs font-medium text-amber-900">
                    {locale === "hi"
                      ? "पुनः प्रयास शेष रहने तक सही उत्तर कुंजी छिपी रहती है।"
                      : "Answer key and explanations remain hidden while retake attempts remain."}
                  </div>
                )}
            </div>
          </div>

          {canRetake && (
            <button
              type="button"
              onClick={() => {
                setSubmission(null);
                setAnswers({});
                setIssuedCertCode(null);
                setViolationCount(0);
                setWarningBanner(null);
                setPrivacyShieldReason(null);
                examActiveRef.current = false;
                isEndingExamRef.current = false;
                strikesRef.current = 0;
                violationLogsRef.current = [];
                lastStrikeAtRef.current = 0;
                autoSubmittedRef.current = false;
                setQuestions(
                  withDefaultOptionOrder(
                    assessment.questions.map((q) => ({
                      ...q,
                      correctIndex: null,
                      explanation: null,
                    }))
                  )
                );
                setSecondsLeft(assessment.durationMin * 60);
                setExamStarted(!isProctored);
              }}
              className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              {locale === "hi" ? "पुनः प्रयास करें" : "Retake Quiz"}
            </button>
          )}
        </div>
      )}

      {/* Pre-Exam Briefing Gate for Proctored Assessments */}
      {isProctored &&
        !examStarted &&
        !submission &&
        !assessment.isExpired &&
        !attemptsExhausted && (
          <div className="bg-white rounded-2xl border-2 border-[#0c2d57]/20 p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-blue-50 text-[#0c2d57] shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#0c2d57]">
                  {locale === "hi"
                    ? "प्रॉक्टर्ड परीक्षा अखंडता नियम"
                    : "Proctored Assessment Integrity Briefing"}
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {locale === "hi"
                    ? "परीक्षा शुरू करने से पहले कृपया निम्नलिखित नियमों की समीक्षा करें। सभी कैमरा जांच आपके ब्राउज़र में स्थानीय रूप से चलती हैं।"
                    : "Please review these examination rules before starting. All webcam checks run locally on your device."}
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                <div className="font-bold text-slate-900">
                  {locale === "hi" ? "1. पूर्ण-स्क्रीन लॉक" : "1. Fullscreen Lock"}
                </div>
                <p className="text-slate-600">
                  {locale === "hi"
                    ? "परीक्षा शुरू होते ही ब्राउज़र पूर्ण-स्क्रीन मोड में खुलेगा। समय से पहले बाहर निकलना लॉग किया जाएगा।"
                    : "The exam opens in fullscreen mode. Exiting fullscreen early triggers an integrity strike."}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                <div className="font-bold text-slate-900">
                  {locale === "hi"
                    ? "2. 3-स्ट्राइक टैब-स्विच स्वतः सबमिट"
                    : "2. 3-Strike Tab-Switch Auto-Submit"}
                </div>
                <p className="text-slate-600">
                  {locale === "hi"
                    ? "टैब बदलने या विंडो फोकस खोने पर चेतावनी मिलेगी। 3 चेतावनियों पर परीक्षा स्वतः सबमिट हो जाएगी।"
                    : "Switching tabs or losing window focus adds a strike. At Strike 3, your answers auto-submit."}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                <div className="font-bold text-slate-900">
                  {locale === "hi"
                    ? "3. कॉपी / स्क्रीन-कैप्चर गोपनीयता शील्ड"
                    : "3. Copy / Screen-Capture Privacy Shield"}
                </div>
                <p className="text-slate-600">
                  {locale === "hi"
                    ? "कॉपी/पेस्ट, प्रिंट, स्क्रीनशॉट शॉर्टकट और देवटूल्स अक्षम हैं; फोकस खोने या कैप्चर प्रयास पर प्रश्न स्वतः छिप जाएंगे।"
                    : "Copy/paste, printing, screenshot shortcuts, and DevTools are blocked; questions automatically hide if focus is lost or capture is attempted."}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                <div className="font-bold text-slate-900">
                  {locale === "hi"
                    ? "4. ऑन-डिवाइस MediaPipe फेस जांच"
                    : "4. On-Device MediaPipe Face Check"}
                </div>
                <p className="text-slate-600">
                  {shouldRunWebcam
                    ? locale === "hi"
                      ? "ऑन-डिवाइस Edge ML जांचता है कि कैमरे में केवल आपका चेहरा दिखाई दे। कोई भी वीडियो फ्रेम अपलोड नहीं होता।"
                      : "On-device Edge ML verifies 1 face in view. Zero video frames are ever uploaded to any server."
                    : locale === "hi"
                    ? "इस परीक्षा में वेबकैम वैकल्पिक है — ब्राउज़र प्रॉक्टरिंग सक्रिय रहेगी।"
                    : "Webcam check is not required for this exam — browser-only proctoring is active."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="text-xs text-slate-600">
                {locale === "hi"
                  ? `अवधि: ${assessment.durationMin} मिनट • शेष प्रयास: ${
                      assessment.maxAttempts - attemptsUsed
                    }`
                  : `Duration: ${assessment.durationMin} min • Remaining attempts: ${
                      assessment.maxAttempts - attemptsUsed
                    }`}
              </div>
              <button
                type="button"
                onClick={handleStartProctoredExam}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0c2d57] hover:bg-[#133e75] text-white font-semibold text-sm shadow-sm cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {locale === "hi"
                    ? "प्रॉक्टर्ड परीक्षा शुरू करें"
                    : "Start Proctored Exam"}
                </span>
              </button>
            </div>
          </div>
        )}

      {/* Baseline Skill Gap & Personalized Recommendations Output */}
      {issuedCertCode && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-400 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Award className="w-7 h-7 text-emerald-700 shrink-0" />
            <div>
              <div className="font-bold text-sm text-emerald-950">
                {locale === "hi"
                  ? "सत्यापित PDF/QR प्रमाणपत्र जारी हो गया है!"
                  : "Verifiable PDF/QR Certificate Issued!"}
              </div>
              <div className="text-xs font-mono text-emerald-800">
                {issuedCertCode}
              </div>
            </div>
          </div>
          <Link
            href={`/certificates/${issuedCertCode}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shrink-0"
          >
            <Award className="w-4 h-4" />
            <span>
              {locale === "hi"
                ? "प्रमाणपत्र देखें / डाउनलोड करें"
                : "View / Download PDF Certificate"}
            </span>
          </Link>
        </div>
      )}

      {competencyResult && (
        <div className="bg-white rounded-2xl border border-emerald-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-[#0c2d57]">
            <Sparkles className="w-5 h-5 text-[#ea580c]" />
            <h2 className="font-bold text-lg">
              {locale === "hi"
                ? "कौशल अंतर विश्लेषण और अनुशंसित अध्ययन पथ"
                : "Skill-Gap Breakdown & Auto-Recommended Learning Path"}
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {competencyResult.competencies.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-slate-200 p-3.5 bg-slate-50"
              >
                <div className="text-xs font-bold text-slate-900">
                  {locale === "hi" ? c.titleHi : c.title}
                </div>
                <div className="mt-1 flex items-center justify-between text-xs">
                  <span>
                    Score: <strong>{c.currentScore ?? 0}%</strong> / Target{" "}
                    {c.targetScore}%
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      c.status === "ON_TRACK"
                        ? "bg-emerald-100 text-emerald-800"
                        : c.status === "CRITICAL_GAP"
                        ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {formatEnumLabel(c.status, locale)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <h3 className="font-bold text-sm text-slate-800">
              {locale === "hi"
                ? "प्राथमिकता अनुशंसित पाठ्यक्रम:"
                : "Top Recommended IMD Courses:"}
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {competencyResult.recommendations.slice(0, 4).map((rec) => (
                <Link
                  key={rec.id}
                  href={`/courses/${rec.id}`}
                  className="rounded-xl border border-slate-200 p-4 hover:border-[#0c2d57] transition block"
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-[#0c2d57]">{rec.code}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        rec.priority === "HIGH"
                          ? "bg-red-100 text-red-800"
                          : rec.priority === "MEDIUM"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {rec.priority} PRIORITY
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-slate-900">
                    {locale === "hi" ? rec.titleHi : rec.title}
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    {locale === "hi" ? rec.reasonHi : rec.reasonEn}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Print-only block notice when user tries to print/export PDF during proctored exam */}
      {proctoringLive && (
        <div className="proctored-print-blocked-notice rounded-2xl border-2 border-red-500 bg-slate-950 text-white p-8 text-center">
          <h2 className="text-lg font-bold">
            {locale === "hi"
              ? "प्रॉक्टर्ड परीक्षा सामग्री मुद्रण के लिए अवरुद्ध है"
              : "Proctored Exam Content Hidden from Print / Export"}
          </h2>
          <p className="text-sm text-slate-300 mt-2">
            {locale === "hi"
              ? "सक्रिय परीक्षा के दौरान प्रश्न और विकल्प मुद्रित या PDF में सहेजे नहीं जा सकते।"
              : "Assessment questions and options cannot be printed or exported to PDF while an exam is active."}
          </p>
        </div>
      )}

      {/* Privacy Blackout Shield when focus is lost, fullscreen exited, or capture/print attempted */}
      {proctoringLive && privacyShieldReason && (
        <div className="rounded-2xl bg-slate-950 text-white border-2 border-red-500 p-8 shadow-xl text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-red-500/20 border border-red-400 flex items-center justify-center">
            <Lock className="w-6 h-6 text-red-400" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold">
              {locale === "hi"
                ? "गोपनीयता शील्ड सक्रिय — परीक्षा प्रश्न छिपाए गए हैं"
                : "Privacy Blackout Shield Active — Questions Hidden"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
              {privacyShieldReason === "FULLSCREEN_EXIT"
                ? locale === "hi"
                  ? "आप पूर्ण-स्क्रीन मोड से बाहर आ गए हैं। प्रश्नों को पुनः देखने के लिए पूर्ण-स्क्रीन मोड में वापस जाएं।"
                  : "You exited fullscreen mode. Re-enter fullscreen to view the exam questions again."
                : privacyShieldReason === "PRINT_SCREEN" ||
                  privacyShieldReason === "PRINT_ATTEMPT"
                ? locale === "hi"
                  ? "स्क्रीन-कैप्चर या प्रिंट प्रयास का पता चला है। अखंडता सुरक्षा के लिए प्रश्न अस्थायी रूप से छिपा दिए गए हैं।"
                  : "A screen-capture or print attempt was detected. Questions have been hidden for exam integrity."
                : locale === "hi"
                ? "परीक्षा विंडो से बाहर फोकस जाने या टैब बदलने के कारण प्रश्न छिपा दिए गए हैं।"
                : "Questions are hidden while the exam window is unfocused or inactive."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (
                privacyShieldReason === "FULLSCREEN_EXIT" &&
                typeof document !== "undefined" &&
                document.documentElement.requestFullscreen &&
                !document.fullscreenElement
              ) {
                document.documentElement
                  .requestFullscreen()
                  .then(() => {
                    wasFullscreenRef.current = true;
                    setPrivacyShieldReason(null);
                  })
                  .catch(() => {
                    setPrivacyShieldReason(null);
                  });
                return;
              }
              setPrivacyShieldReason(null);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-semibold cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {privacyShieldReason === "FULLSCREEN_EXIT"
                ? locale === "hi"
                  ? "पूर्ण-स्क्रीन में वापस जाएं और परीक्षा जारी रखें"
                  : "Re-enter Fullscreen & Resume Exam"
                : locale === "hi"
                ? "परीक्षा पुनः शुरू करें"
                : "Resume Exam"}
            </span>
          </button>
        </div>
      )}

      {/* Questions List (hidden on Trainee view while waiting at Pre-Exam Briefing Gate or during Privacy Blackout) */}
      {(userRole !== "TRAINEE" ||
        !isProctored ||
        examStarted ||
        Boolean(submission) ||
        assessment.isExpired ||
        attemptsExhausted) && (
        <form
          onSubmit={handleSubmit}
          className={`${proctoringLive ? "proctored-exam-protected " : ""}${
            proctoringLive && privacyShieldReason ? "hidden" : "space-y-4"
          }`}
        >
          {questions.map((q, idx) => {
            const opts = locale === "hi" ? q.optionsHi : q.options;
            const optionOrder =
              q.optionOrder && q.optionOrder.length === opts.length
                ? q.optionOrder
                : opts.map((_, i) => i);
            const selected = answers[q.id];

            return (
              <div
                key={q.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#154c8a]">
                    Q{idx + 1}
                    {q.competencyTitle
                      ? ` • ${
                          locale === "hi"
                            ? q.competencyTitleHi
                            : q.competencyTitle
                        }`
                      : ""}
                  </span>
                  {submission && q.correctIndex !== null && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        selected === q.correctIndex
                          ? "text-emerald-700"
                          : "text-red-700"
                      }`}
                    >
                      {selected === q.correctIndex ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Correct
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" />
                          Incorrect
                        </>
                      )}
                    </span>
                  )}
                </div>

                <div className="font-semibold text-sm text-slate-900">
                  {locale === "hi" ? q.promptHi : q.prompt}
                </div>

                <div className="space-y-2">
                  {optionOrder.map((origIdx, displayIdx) => {
                    const opt = opts[origIdx];
                    const isChosen = selected === origIdx;
                    const isCorrectOpt = q.correctIndex === origIdx;
                    let rowStyle = "border-slate-200 hover:bg-slate-50";
                    if (q.correctIndex !== null) {
                      if (isCorrectOpt) {
                        rowStyle = "border-emerald-400 bg-emerald-50";
                      } else if (isChosen && !isCorrectOpt) {
                        rowStyle = "border-red-300 bg-red-50";
                      }
                    } else if (isChosen) {
                      rowStyle = "border-[#0c2d57] bg-blue-50";
                    }

                    return (
                      <label
                        key={`${q.id}-${origIdx}-${displayIdx}`}
                        className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm cursor-pointer transition ${rowStyle}`}
                      >
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          disabled={!canAttempt}
                          checked={isChosen}
                          onChange={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [q.id]: origIdx,
                            }))
                          }
                          className="accent-[#0c2d57]"
                        />
                        <span className="text-slate-800">{opt}</span>
                      </label>
                    );
                  })}
                </div>

                {q.explanation && q.correctIndex !== null && (
                  <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2 text-xs text-slate-600">
                    <strong>
                      {locale === "hi" ? "व्याख्या:" : "Explanation:"}
                    </strong>{" "}
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}

          {canAttempt && (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white font-semibold text-sm shadow-sm cursor-pointer disabled:opacity-50"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>
                {submitting
                  ? locale === "hi"
                    ? "मूल्यांकन हो रहा है..."
                    : "Grading..."
                  : locale === "hi"
                  ? "परीक्षा सबमिट करें"
                  : "Submit Assessment"}
              </span>
            </button>
          )}
        </form>
      )}

      {/* On-Device Edge ML Webcam Proctor (active only during live proctored exam with requireWebcam) */}
      {shouldRunWebcam && (
        <WebcamProctor
          active={proctoringLive}
          locale={locale}
          onViolation={(type, message) =>
            registerStrikeRef.current(type, message, false)
          }
          onInfo={logProctorInfo}
          onWebcamActiveChange={(activeState) => {
            webcamActiveRef.current = activeState;
          }}
        />
      )}

      {/* Trainer/Admin Monitoring Table */}
      {userRole !== "TRAINEE" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[#0c2d57]">
              <Users className="w-5 h-5 text-[#ea580c]" />
              <h2 className="font-bold text-base">
                {locale === "hi"
                  ? "प्रशिक्षु भागीदारी एवं स्कोर निगरानी"
                  : "Trainee Participation & Score Monitoring"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() =>
                downloadCsvFile(
                  `assessment-scores-${assessment.id}.csv`,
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
                    assessment.title,
                    r.name,
                    r.email,
                    r.department,
                    r.cadre,
                    r.status,
                    r.scorePct ?? "",
                    r.passed === null ? "" : r.passed ? "PASS" : "FAIL",
                    r.proctoringStatus ?? "",
                    r.violationCount,
                    r.submittedAt ?? "",
                  ])
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {locale === "hi" ? "स्कोर CSV निर्यात करें" : "Export Scores CSV"}
              </span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-3 px-4">
                    {locale === "hi" ? "प्रशिक्षु" : "Trainee"}
                  </th>
                  <th className="py-3 px-4">
                    {locale === "hi" ? "प्रभाग / संवर्ग" : "Division / Cadre"}
                  </th>
                  <th className="py-3 px-4">
                    {locale === "hi" ? "स्थिति" : "Status"}
                  </th>
                  <th className="py-3 px-4">
                    {locale === "hi" ? "अंक" : "Score"}
                  </th>
                  <th className="py-3 px-4">
                    {locale === "hi" ? "अखंडता" : "Integrity"}
                  </th>
                  <th className="py-3 px-4 text-right">
                    {locale === "hi" ? "कार्रवाई" : "Action"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monitoringRows.map((row) => {
                  const isExpanded = expandedRowUserId === row.userId;
                  const logSummary = row.violationLogs
                    .map(
                      (l) =>
                        `${new Date(l.timestamp).toLocaleTimeString()} [${l.type}] ${l.message}`
                    )
                    .join("\n");

                  return (
                    <React.Fragment key={row.userId}>
                      <tr>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">
                            {locale === "hi" && row.nameHi
                              ? row.nameHi
                              : row.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {row.email}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          <div>{row.department}</div>
                          <div className="text-slate-400">{row.cadre}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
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
                        <td className="py-3 px-4 font-semibold text-slate-900">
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
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <span title={logSummary || undefined}>
                              {renderIntegrityBadge(
                                row.proctoringStatus,
                                row.violationCount
                              )}
                            </span>
                            {row.violationLogs.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedRowUserId(
                                    isExpanded ? null : row.userId
                                  )
                                }
                                className="text-[11px] font-semibold text-[#0c2d57] hover:underline cursor-pointer"
                              >
                                {isExpanded
                                  ? locale === "hi"
                                    ? "छिपाएं"
                                    : "Hide logs"
                                  : locale === "hi"
                                  ? "लॉग देखें"
                                  : "Logs"}
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {row.status === "SUBMITTED" ? (
                            <button
                              type="button"
                              disabled={resettingUserId === row.userId}
                              onClick={() =>
                                handleResetAttempt(row.userId, row.name)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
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
                      {isExpanded && row.violationLogs.length > 0 && (
                        <tr className="bg-slate-50">
                          <td colSpan={6} className="px-4 py-3 text-xs">
                            <div className="font-bold text-slate-700 mb-1.5">
                              {locale === "hi"
                                ? "प्रॉक्टरिंग घटना लॉग"
                                : "Proctoring Event Timeline"}
                            </div>
                            <ul className="space-y-1 text-slate-600">
                              {row.violationLogs.map((log, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <span className="font-mono text-[11px] text-slate-500 shrink-0">
                                    {new Date(log.timestamp).toLocaleTimeString()}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-800 font-mono text-[10px] font-bold shrink-0">
                                    {log.type}
                                  </span>
                                  <span>{log.message}</span>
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
        </div>
      )}
    </div>
  );
}
