"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Lock,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { downloadCsvFile } from "@/lib/csv";
import type { CompetencyStatus, RecommendedCourse } from "@/lib/competency";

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
    courseId: string | null;
    courseTitle: string | null;
    courseTitleHi: string | null;
    questions: QuestionItem[];
  };
  initialSubmission: {
    id: string;
    scorePct: number;
    passed: boolean;
    answers: Record<string, number>;
    submittedAt: string;
  } | null;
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
  }>;
}) {
  const { locale } = useLanguage();
  const [answers, setAnswers] = useState<Record<string, number>>(
    initialSubmission?.answers ?? {}
  );
  const [submission, setSubmission] = useState(initialSubmission);
  const [questions, setQuestions] = useState<QuestionItem[]>(
    assessment.questions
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
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const autoSubmittedRef = useRef(false);

  const backHref =
    userRole === "ADMIN"
      ? "/admin"
      : userRole === "TRAINER"
      ? "/trainer"
      : "/trainee";

  const canAttempt =
    userRole === "TRAINEE" && !assessment.isExpired && !submission;

  const submitAssessment = useCallback(
    async (answersPayload: Record<string, number>) => {
      setError(null);
      setSubmitting(true);
      try {
        const res = await fetch(`/api/assessments/${assessment.id}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: answersPayload }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Failed to submit assessment.");
          return;
        }

        setSubmission({
          id: data.submission.id,
          scorePct: data.submission.scorePct,
          passed: data.submission.passed,
          answers: answersPayload,
          submittedAt: data.submission.submittedAt,
        });

        const reviewMap = new Map<
          string,
          { correctIndex: number; explanation: string | null }
        >(
          (data.review || []).map(
            (r: {
              questionId: string;
              correctIndex: number;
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
        setSubmitting(false);
      }
    },
    [assessment.id, assessment.isBaseline]
  );

  useEffect(() => {
    if (!canAttempt) return;
    autoSubmittedRef.current = false;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            void submitAssessment(answersRef.current);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [canAttempt, submitAssessment]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAssessment(answers);
  };

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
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
            <div>
              <div className="text-lg font-extrabold text-slate-900">
                {locale === "hi" ? "आपका स्कोर:" : "Your Score:"}{" "}
                {submission.scorePct}%{" "}
                <span className="text-sm font-bold">
                  ({submission.passed ? "PASSED" : "NEEDS IMPROVEMENT"})
                </span>
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                {locale === "hi" ? "सबमिट समय:" : "Submitted:"}{" "}
                {new Date(submission.submittedAt).toLocaleString()}
              </div>
            </div>
          </div>

          {!assessment.isExpired && userRole === "TRAINEE" && (
            <button
              type="button"
              onClick={() => {
                setSubmission(null);
                setAnswers({});
                setIssuedCertCode(null);
                setQuestions((prev) =>
                  prev.map((q) => ({
                    ...q,
                    correctIndex: null,
                    explanation: null,
                  }))
                );
                setSecondsLeft(assessment.durationMin * 60);
              }}
              className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              {locale === "hi" ? "पुनः प्रयास करें" : "Retake Quiz"}
            </button>
          )}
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
                    {c.status}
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

      {/* Questions List (Interactive for Trainee, Answer Key for Review / Trainer) */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {questions.map((q, idx) => {
          const opts = locale === "hi" ? q.optionsHi : q.options;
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
                {opts.map((opt, optIdx) => {
                  const isChosen = selected === optIdx;
                  const isCorrectOpt = q.correctIndex === optIdx;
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
                      key={optIdx}
                      className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm cursor-pointer transition ${rowStyle}`}
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        disabled={!canAttempt}
                        checked={isChosen}
                        onChange={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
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
                  <strong>{locale === "hi" ? "व्याख्या:" : "Explanation:"}</strong>{" "}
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
                    "Submitted At",
                  ],
                  monitoring.map((r) => [
                    assessment.title,
                    r.name,
                    r.email,
                    r.department,
                    r.cadre,
                    r.status,
                    r.scorePct ?? "",
                    r.passed === null ? "" : r.passed ? "PASS" : "FAIL",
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
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monitoring.map((row) => (
                  <tr key={row.userId}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {locale === "hi" && row.nameHi ? row.nameHi : row.name}
                      </div>
                      <div className="text-xs text-slate-500">{row.email}</div>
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
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {row.scorePct !== null
                        ? `${row.scorePct}% (${row.passed ? "PASS" : "FAIL"})`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
