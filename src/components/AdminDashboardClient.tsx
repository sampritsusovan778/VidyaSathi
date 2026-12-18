"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  BarChart3,
  BookOpen,
  Check,
  Clock,
  Compass,
  Download,
  Edit3,
  Megaphone,
  Pin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLanguage } from "./LanguageProvider";
import { downloadCsvFile } from "@/lib/csv";
import { formatEnumLabel } from "@/lib/format";
import type { TrainerMatchResult } from "@/lib/competency-mapping";

type AdminTab = "ANALYTICS" | "USERS" | "MAPPING" | "CMS";

interface ManagedUser {
  id: string;
  email: string;
  name: string;
  nameHi: string | null;
  role: "TRAINEE" | "TRAINER" | "ADMIN";
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  department: string;
  cadre: string;
  employeeCode: string | null;
  createdAt: string;
}

interface CourseSummary {
  id: string;
  code: string;
  title: string;
  titleHi: string;
  subject: string;
  trainerId: string;
  trainerName: string;
}

interface NoticeRow {
  id: string;
  category: "NOTIFICATION" | "ANNOUNCEMENT" | "ACHIEVEMENT" | "NEW_CONTENT";
  title: string;
  titleHi: string;
  summary: string;
  summaryHi: string;
  badge: string;
  badgeHi: string;
  isPinned: boolean;
  publishedAt: string;
}

interface AnalyticsPayload {
  kpis: {
    totalUsers: number;
    approvedTrainees: number;
    pendingApprovals: number;
    totalCourses: number;
    totalEnrollments: number;
    completedEnrollments: number;
    completionRatePct: number;
    totalCertificates: number;
    totalSubmissions: number;
    assessmentPassRatePct: number;
    avgAssessmentScorePct: number;
  };
  courseStats: Array<{
    id: string;
    code: string;
    title: string;
    subject: string;
    enrolled: number;
    completed: number;
    certificates: number;
    avgScore: number;
  }>;
  enrollmentStatusData: Array<{ name: string; value: number }>;
  assessmentStats: Array<{
    id: string;
    name: string;
    title: string;
    submissions: number;
    passRate: number;
    avgScore: number;
  }>;
  competencies: Array<{
    id: string;
    code: string;
    title: string;
    titleHi: string;
    targetScore: number;
  }>;
  heatmap: Array<{
    division: string;
    traineeCount: number;
    cells: Array<{
      competencyId: string;
      competencyCode: string;
      competencyTitle: string;
      competencyTitleHi: string;
      targetScore: number;
      avgScore: number | null;
      assessedCount: number;
      completedCount: number;
    }>;
  }>;
}

const PIE_COLORS = ["#15803d", "#0c2d57", "#ea580c"];

export function AdminDashboardClient({
  currentAdmin,
  initialUsers,
  initialCourses,
  initialNotices,
  initialAnalytics,
  initialMatches,
}: {
  currentAdmin: {
    id: string;
    name: string;
    nameHi: string | null;
    department: string;
    cadre: string;
  };
  initialUsers: ManagedUser[];
  initialCourses: CourseSummary[];
  initialNotices: NoticeRow[];
  initialAnalytics: AnalyticsPayload;
  initialMatches: TrainerMatchResult[];
}) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("ANALYTICS");
  const [mounted, setMounted] = useState(false);

  // Analytics state
  const [analytics, setAnalytics] = useState<AnalyticsPayload>(initialAnalytics);
  const [refreshingAnalytics, setRefreshingAnalytics] = useState(false);

  // Users state
  const [users, setUsers] = useState<ManagedUser[]>(initialUsers);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [userFilter, setUserFilter] = useState<
    "ALL" | "PENDING" | "APPROVED" | "REJECTED"
  >("ALL");

  // Competency Mapping state
  const [courses, setCourses] = useState<CourseSummary[]>(initialCourses);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    initialCourses[0]?.id ?? ""
  );
  const [topicKeywords, setTopicKeywords] = useState("");
  const [matches, setMatches] = useState<TrainerMatchResult[]>(initialMatches);
  const [loadingMap, setLoadingMap] = useState(false);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [mapMsg, setMapMsg] = useState<string | null>(null);

  // Homepage CMS state
  const [notices, setNotices] = useState<NoticeRow[]>(initialNotices);
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);
  const [noticeCategory, setNoticeCategory] =
    useState<NoticeRow["category"]>("ANNOUNCEMENT");
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeTitleHi, setNoticeTitleHi] = useState("");
  const [noticeSummary, setNoticeSummary] = useState("");
  const [noticeSummaryHi, setNoticeSummaryHi] = useState("");
  const [noticeBadge, setNoticeBadge] = useState("");
  const [noticePinned, setNoticePinned] = useState(false);
  const [savingNotice, setSavingNotice] = useState(false);
  const [cmsMsg, setCmsMsg] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const refreshAnalytics = async () => {
    setRefreshingAnalytics(true);
    try {
      const res = await fetch("/api/admin/analytics");
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } finally {
      setRefreshingAnalytics(false);
    }
  };

  const updateUser = async (
    userId: string,
    payload: {
      approvalStatus?: "APPROVED" | "REJECTED" | "PENDING";
      role?: "TRAINEE" | "TRAINER" | "ADMIN";
    }
  ) => {
    setUpdatingId(userId);
    try {
      const res = await fetch("/api/admin/approvals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, ...payload }),
      });
      if (res.ok) {
        const data = await res.json();
        setUsers((prev) =>
          prev.map((u) =>
            u.id === userId
              ? {
                  ...u,
                  approvalStatus: data.user.approvalStatus,
                  role: data.user.role,
                }
              : u
          )
        );
        router.refresh();
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const runCompetencyMapping = async (
    courseIdArg?: string,
    keywordsArg?: string
  ) => {
    setLoadingMap(true);
    setMapMsg(null);
    try {
      const params = new URLSearchParams();
      if (courseIdArg) params.set("courseId", courseIdArg);
      if (keywordsArg?.trim()) params.set("keywords", keywordsArg.trim());
      const res = await fetch(`/api/admin/competency-mapping?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setMatches(data.matches || []);
      }
    } finally {
      setLoadingMap(false);
    }
  };

  const handleAssignTrainer = async (trainerId: string) => {
    if (!selectedCourseId) return;
    setAssigningId(trainerId);
    setMapMsg(null);
    try {
      const res = await fetch("/api/admin/competency-mapping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: selectedCourseId, trainerId }),
      });
      const data = await res.json();
      if (res.ok) {
        setCourses((prev) =>
          prev.map((c) =>
            c.id === selectedCourseId
              ? {
                  ...c,
                  trainerId,
                  trainerName: data.course.trainer.name,
                }
              : c
          )
        );
        setMapMsg(
          locale === "hi"
            ? `${data.course.code} के लिए प्रशिक्षक सफलतापूर्वक असाइन किए गए।`
            : `Assigned ${data.course.trainer.name} to ${data.course.code}.`
        );
        router.refresh();
      }
    } finally {
      setAssigningId(null);
    }
  };

  const resetCmsForm = () => {
    setEditingNoticeId(null);
    setNoticeCategory("ANNOUNCEMENT");
    setNoticeTitle("");
    setNoticeTitleHi("");
    setNoticeSummary("");
    setNoticeSummaryHi("");
    setNoticeBadge("");
    setNoticePinned(false);
  };

  const handleSaveNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingNotice(true);
    setCmsMsg(null);
    try {
      const url = editingNoticeId
        ? `/api/admin/notices/${editingNoticeId}`
        : "/api/admin/notices";
      const method = editingNoticeId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: noticeCategory,
          title: noticeTitle,
          titleHi: noticeTitleHi || noticeTitle,
          summary: noticeSummary,
          summaryHi: noticeSummaryHi || noticeSummary,
          badge: noticeBadge || noticeCategory,
          badgeHi: noticeBadge || noticeCategory,
          isPinned: noticePinned,
        }),
      });
      const data = await res.json();
      if (res.ok && data.notice) {
        if (editingNoticeId) {
          setNotices((prev) =>
            prev.map((n) => (n.id === editingNoticeId ? data.notice : n))
          );
          setCmsMsg(
            locale === "hi"
              ? "सूचना अपडेट हो गई और होमपेज पर लाइव है।"
              : "Notice updated and live on homepage."
          );
        } else {
          setNotices((prev) => [data.notice, ...prev]);
          setCmsMsg(
            locale === "hi"
              ? "सूचना मुख्य पोर्टल होमपेज पर प्रकाशित हो गई।"
              : "Notice published to main portal homepage."
          );
        }
        resetCmsForm();
        router.refresh();
      }
    } finally {
      setSavingNotice(false);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    const res = await fetch(`/api/admin/notices/${id}`, { method: "DELETE" });
    if (res.ok) {
      setNotices((prev) => prev.filter((n) => n.id !== id));
      router.refresh();
    }
  };

  const handleExportAnalyticsCsv = () => {
    const compHeaders = analytics.competencies.map(
      (c) => `${c.code} Score (%)`
    );
    const headers = [
      "Section",
      "Code / Division",
      "Title / Trainees",
      "Subject / Metric",
      "Enrolled",
      "Completed",
      "Certificates",
      "Avg Score (%)",
      ...compHeaders,
    ];

    const courseRows = analytics.courseStats.map((c) => [
      "COURSE_METRICS",
      c.code,
      c.title,
      c.subject,
      c.enrolled,
      c.completed,
      c.certificates,
      c.avgScore,
      ...analytics.competencies.map(() => ""),
    ]);

    const heatmapRows = analytics.heatmap.map((row) => [
      "DIVISION_HEATMAP",
      row.division,
      `${row.traineeCount} trainees`,
      "Competency Proficiency",
      "",
      "",
      "",
      "",
      ...row.cells.map((cell) =>
        cell.avgScore !== null ? `${cell.avgScore}%` : "N/A"
      ),
    ]);

    downloadCsvFile("vidyasathi-moes-imd-analytics.csv", headers, [
      ...courseRows,
      ...heatmapRows,
    ]);
  };

  const pendingCount = users.filter((u) => u.approvalStatus === "PENDING").length;
  const visibleUsers =
    userFilter === "ALL"
      ? users
      : users.filter((u) => u.approvalStatus === userFilter);

  const selectedCourse = courses.find((c) => c.id === selectedCourseId);

  const tabs: Array<{ key: AdminTab; labelEn: string; labelHi: string }> = [
    { key: "ANALYTICS", labelEn: "Analytics & Heatmap", labelHi: "विश्लेषण एवं हीटमैप" },
    {
      key: "USERS",
      labelEn: `Approvals & Roles (${pendingCount})`,
      labelHi: `अनुमोदन और भूमिकाएं (${pendingCount})`,
    },
    { key: "MAPPING", labelEn: "Competency Mapping", labelHi: "दक्षता मानचित्रण" },
    { key: "CMS", labelEn: "Homepage CMS", labelHi: "होमपेज सीएमएस" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Nodal Officer Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0c2d57] text-xs font-bold mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#ea580c]" />
            <span>
              {locale === "hi"
                ? "MoES / IMD नोडल प्रशासक कमांड"
                : "MoES / IMD NODAL ADMIN COMMAND"}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0c2d57]">
            {locale === "hi" && currentAdmin.nameHi
              ? currentAdmin.nameHi
              : currentAdmin.name}
          </h1>
          <p className="text-sm text-slate-600">
            {currentAdmin.cadre} • {currentAdmin.department}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-center">
            <Clock className="w-4 h-4 text-amber-700 mx-auto mb-1" />
            <div className="text-lg font-bold text-amber-900">{pendingCount}</div>
            <div className="text-[11px] text-amber-800">
              {locale === "hi" ? "लंबित" : "Pending"}
            </div>
          </div>
          <div className="rounded-xl bg-blue-50 px-4 py-2.5 text-center">
            <BookOpen className="w-4 h-4 text-[#0c2d57] mx-auto mb-1" />
            <div className="text-lg font-bold text-[#0c2d57]">
              {analytics.kpis.totalEnrollments}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "नामांकन" : "Enrollments"}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-center">
            <Award className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
            <div className="text-lg font-bold text-emerald-900">
              {analytics.kpis.totalCertificates}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "प्रमाणपत्र" : "Certs Issued"}
            </div>
          </div>
          <div className="rounded-xl bg-purple-50 px-4 py-2.5 text-center">
            <BarChart3 className="w-4 h-4 text-purple-700 mx-auto mb-1" />
            <div className="text-lg font-bold text-purple-900">
              {analytics.kpis.assessmentPassRatePct}%
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "उत्तीर्ण दर" : "Pass Rate"}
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

      {/* TAB 1: ANALYTICS & LIVE HEATMAP */}
      {activeTab === "ANALYTICS" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-lg text-[#0c2d57]">
              {locale === "hi"
                ? "लाइव संगठन प्रशिक्षण विश्लेषण"
                : "Live Organization Training & Competency Analytics"}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportAnalyticsCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0c2d57] hover:bg-[#133e75] text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {locale === "hi"
                    ? "विश्लेषण CSV निर्यात करें"
                    : "Export Analytics CSV"}
                </span>
              </button>
              <button
                type="button"
                onClick={refreshAnalytics}
                disabled={refreshingAnalytics}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${refreshingAnalytics ? "animate-spin" : ""}`}
                />
                <span>{locale === "hi" ? "रीफ्रेश करें" : "Refresh Live"}</span>
              </button>
            </div>
          </div>

          {/* KPI Summary Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs text-slate-500 font-semibold">
                {locale === "hi" ? "सक्रिय प्रशिक्षु" : "Approved Trainees"}
              </div>
              <div className="text-2xl font-extrabold text-[#0c2d57] mt-1">
                {analytics.kpis.approvedTrainees}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {analytics.kpis.totalUsers}{" "}
                {locale === "hi" ? "कुल खाते" : "total accounts"}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs text-slate-500 font-semibold">
                {locale === "hi" ? "पाठ्यक्रम पूर्णता दर" : "Course Completion Rate"}
              </div>
              <div className="text-2xl font-extrabold text-emerald-700 mt-1">
                {analytics.kpis.completionRatePct}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {analytics.kpis.completedEnrollments}/
                {analytics.kpis.totalEnrollments}{" "}
                {locale === "hi" ? "नामांकन" : "enrollments"}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs text-slate-500 font-semibold">
                {locale === "hi" ? "औसत परीक्षा स्कोर" : "Avg Assessment Score"}
              </div>
              <div className="text-2xl font-extrabold text-[#ea580c] mt-1">
                {analytics.kpis.avgAssessmentScorePct}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {analytics.kpis.totalSubmissions}{" "}
                {locale === "hi" ? "मूल्यांकित उत्तर" : "submissions graded"}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className="text-xs text-slate-500 font-semibold">
                {locale === "hi" ? "जारी सत्यापित प्रमाणपत्र" : "Verified Certificates"}
              </div>
              <div className="text-2xl font-extrabold text-purple-800 mt-1">
                {analytics.kpis.totalCertificates}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {locale === "hi" ? "क्यूआर-आधारित अभिलेख" : "QR-backed records"}
              </div>
            </div>
          </div>

          {/* Recharts Row */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="font-bold text-sm text-[#0c2d57] mb-3">
                {locale === "hi"
                  ? "पाठ्यक्रम-वार नामांकन, पूर्णता एवं प्रमाणपत्र"
                  : "Enrollments, Completions & Certificates by IMD Course"}
              </h3>
              <div className="h-72 w-full">
                {mounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.courseStats}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Bar
                        dataKey="enrolled"
                        name="Enrolled"
                        fill="#0c2d57"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="completed"
                        name="Completed"
                        fill="#15803d"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="certificates"
                        name="Certificates"
                        fill="#ea580c"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full bg-slate-50 rounded-xl animate-pulse" />
                )}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="font-bold text-sm text-[#0c2d57] mb-3">
                {locale === "hi"
                  ? "नामांकन प्रगति वितरण"
                  : "Enrollment Status Distribution"}
              </h3>
              <div className="h-72 w-full">
                {mounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.enrollmentStatusData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={88}
                        label
                      >
                        {analytics.enrollmentStatusData.map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={PIE_COLORS[idx % PIE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full bg-slate-50 rounded-xl animate-pulse" />
                )}
              </div>
            </div>
          </div>

          {/* Assessment Performance Chart */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="font-bold text-sm text-[#0c2d57] mb-3">
              {locale === "hi"
                ? "विषय-वार परीक्षा उत्तीर्ण दर एवं औसत अंक (%)"
                : "Subject-Wise Assessment Pass Rate & Average Score (%)"}
            </h3>
            <div className="h-64 w-full">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.assessmentStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar
                      dataKey="avgScore"
                      name="Avg Score %"
                      fill="#154c8a"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="passRate"
                      name="Pass Rate %"
                      fill="#15803d"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full bg-slate-50 rounded-xl animate-pulse" />
              )}
            </div>
          </div>

          {/* Live Division × Competency Heatmap */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div>
              <h3 className="font-bold text-base text-[#0c2d57]">
                {locale === "hi"
                  ? "लाइव आईएमडी प्रभाग × दक्षता हीटमैप"
                  : "Live IMD Division × Competency Proficiency Heatmap"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {locale === "hi"
                  ? "प्रशिक्षुओं द्वारा आधारभूत क्विज़ या पाठ्यक्रम प्रमाणपत्र पूरा करने पर तुरंत अपडेट होता है।"
                  : "Updates dynamically from persisted Trainee baseline quizzes, course completions, and earned certificates."}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3 font-bold">
                      {locale === "hi" ? "आईएमडी प्रभाग" : "IMD Division"}
                    </th>
                    {analytics.competencies.map((comp) => (
                      <th key={comp.id} className="py-2.5 px-3 text-center">
                        <div className="font-bold text-[#0c2d57]">{comp.code}</div>
                        <div className="font-normal text-[11px] text-slate-500">
                          {locale === "hi" ? comp.titleHi : comp.title}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics.heatmap.map((row) => (
                    <tr key={row.division}>
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        <div>{row.division}</div>
                        <div className="text-[11px] text-slate-400 font-normal">
                          {row.traineeCount}{" "}
                          {locale === "hi" ? "प्रशिक्षु" : "trainees"}
                        </div>
                      </td>
                      {row.cells.map((cell) => {
                        let cellClass = "bg-slate-100 text-slate-500";
                        if (cell.avgScore !== null) {
                          if (cell.avgScore >= cell.targetScore) {
                            cellClass =
                              "bg-emerald-100 text-emerald-900 border border-emerald-300";
                          } else if (cell.avgScore >= 50) {
                            cellClass =
                              "bg-amber-100 text-amber-900 border border-amber-300";
                          } else {
                            cellClass =
                              "bg-red-100 text-red-900 border border-red-300";
                          }
                        }

                        return (
                          <td key={cell.competencyId} className="py-2 px-2 text-center">
                            <div
                              className={`rounded-lg py-2 px-2 font-bold ${cellClass}`}
                            >
                              {cell.avgScore !== null ? `${cell.avgScore}%` : "—"}
                              <div className="text-[10px] font-normal opacity-80">
                                {cell.completedCount}{" "}
                                {locale === "hi" ? "प्रमाणपत्र/पूर्ण" : "certs/done"}
                              </div>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USER APPROVALS & ROLE MANAGEMENT */}
      {activeTab === "USERS" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[#0c2d57]">
              <Users className="w-5 h-5 text-[#ea580c]" />
              <div>
                <h2 className="font-bold text-base">
                  {locale === "hi"
                    ? "उपयोगकर्ता अनुमोदन एवं भूमिका प्रबंधन"
                    : "User Approval Governance & Role Management"}
                </h2>
                <p className="text-xs text-slate-500">
                  {locale === "hi"
                    ? "PENDING / APPROVED / REJECTED खाते प्रबंधित करें और भूमिकाएं बदलें।"
                    : "Approve/reject registrations and update roles (Trainee / Trainer / Admin) in real time."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["ALL", "PENDING", "APPROVED", "REJECTED"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setUserFilter(tab)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    userFilter === tab
                      ? "bg-[#0c2d57] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-3 px-4">
                    {locale === "hi" ? "अधिकारी / ईमेल" : "Official / Email"}
                  </th>
                  <th className="py-3 px-4">
                    {locale === "hi" ? "भूमिका" : "Role"}
                  </th>
                  <th className="py-3 px-4">
                    {locale === "hi" ? "प्रभाग एवं संवर्ग" : "Division & Cadre"}
                  </th>
                  <th className="py-3 px-4">
                    {locale === "hi" ? "स्थिति" : "Status"}
                  </th>
                  <th className="py-3 px-4 text-right">
                    {locale === "hi" ? "अनुमोदन कार्रवाई" : "Approval Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {locale === "hi" && u.nameHi ? u.nameHi : u.name}
                      </div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      {u.id === currentAdmin.id ? (
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-xs font-semibold">
                          {u.role}
                        </span>
                      ) : (
                        <select
                          aria-label={`Role for ${u.email}`}
                          value={u.role}
                          disabled={updatingId === u.id}
                          onChange={(e) =>
                            updateUser(u.id, {
                              role: e.target.value as
                                | "TRAINEE"
                                | "TRAINER"
                                | "ADMIN",
                            })
                          }
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold bg-white"
                        >
                          <option value="TRAINEE">TRAINEE</option>
                          <option value="TRAINER">TRAINER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <div>{u.department}</div>
                      <div className="text-slate-400">{u.cadre}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          u.approvalStatus === "APPROVED"
                            ? "bg-emerald-50 text-emerald-700"
                            : u.approvalStatus === "PENDING"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {u.approvalStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {u.id === currentAdmin.id ? (
                        <span className="text-xs text-slate-400">
                          {locale === "hi" ? "वर्तमान प्रशासक" : "Current Admin"}
                        </span>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          {u.approvalStatus !== "APPROVED" && (
                            <button
                              type="button"
                              disabled={updatingId === u.id}
                              onClick={() =>
                                updateUser(u.id, { approvalStatus: "APPROVED" })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{locale === "hi" ? "स्वीकृत करें" : "Approve"}</span>
                            </button>
                          )}
                          {u.approvalStatus !== "REJECTED" && (
                            <button
                              type="button"
                              disabled={updatingId === u.id}
                              onClick={() =>
                                updateUser(u.id, { approvalStatus: "REJECTED" })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>{locale === "hi" ? "अस्वीकार करें" : "Reject"}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: COMPETENCY MAPPING ENGINE */}
      {activeTab === "MAPPING" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-[#0c2d57]">
              <Compass className="w-5 h-5 text-[#ea580c]" />
              <div>
                <h2 className="font-bold text-base">
                  {locale === "hi"
                    ? "दक्षता मानचित्रण एवं प्रशिक्षक रैंकिंग इंजन"
                    : "Competency Mapping Engine — Auto-Rank IMD Trainers"}
                </h2>
                <p className="text-xs text-slate-500">
                  {locale === "hi"
                    ? "विषय विशेषज्ञता टैग, योग्यता, अनुभव और प्रशिक्षु रेटिंग के आधार पर पारदर्शी स्कोर।"
                    : "Ranks approved trainers using expertise tags (45 pts), qualifications (15 pts), experience (20 pts), and feedback rating (20 pts)."}
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5">
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi" ? "लक्षित आईएमडी पाठ्यक्रम" : "Target IMD Course"}
                </label>
                <select
                  value={selectedCourseId}
                  onChange={(e) => {
                    const cid = e.target.value;
                    setSelectedCourseId(cid);
                    void runCompetencyMapping(cid, topicKeywords);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {locale === "hi" ? c.titleHi : c.title} (
                      {locale === "hi" ? "संकाय" : "Faculty"}: {c.trainerName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-5">
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi"
                    ? "कस्टम विषय / कीवर्ड"
                    : "Custom Topic / Subject Keywords"}
                </label>
                <input
                  type="text"
                  value={topicKeywords}
                  onChange={(e) => setTopicKeywords(e.target.value)}
                  placeholder={
                    locale === "hi"
                      ? "उदा., WRF, डेटा आत्मसात, ड्वोरक, INSAT"
                      : "e.g., WRF, Data Assimilation, Dvorak, INSAT"
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="button"
                  disabled={loadingMap}
                  onClick={() =>
                    runCompetencyMapping(selectedCourseId, topicKeywords)
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0c2d57] hover:bg-[#133e75] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {loadingMap
                      ? locale === "hi"
                        ? "रैंकिंग..."
                        : "Ranking..."
                      : locale === "hi"
                      ? "रैंक करें"
                      : "Rank"}
                  </span>
                </button>
              </div>
            </div>

            {mapMsg && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-semibold text-emerald-800">
                {mapMsg}
              </div>
            )}
          </div>

          <div className="space-y-4">
            {matches.map((m, idx) => {
              const isAssigned = selectedCourse?.trainerId === m.trainerId;
              return (
                <div
                  key={m.trainerId}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#0c2d57] text-white text-xs font-bold">
                        #{idx + 1} • {m.totalScore}/100 Match
                      </span>
                      <span className="font-bold text-base text-slate-900">
                        {locale === "hi" && m.nameHi ? m.nameHi : m.name}
                      </span>
                      <span className="text-xs text-slate-500">
                        • {m.department} ({m.experienceYears} yrs)
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        {m.rating.toFixed(1)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700">
                      <strong>
                        {locale === "hi" ? "मिलान कारण:" : "Why Matched:"}
                      </strong>{" "}
                      {locale === "hi" ? m.whyMatchedHi : m.whyMatchedEn}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {m.expertiseTags.map((tag) => {
                        const hit = m.matchedTags.includes(tag);
                        return (
                          <span
                            key={tag}
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              hit
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {tag}
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 pt-1">
                      <span>
                        {locale === "hi" ? "टैग" : "Tags"}: {m.breakdown.tagScore}/45
                      </span>
                      <span>
                        {locale === "hi" ? "योग्यता" : "Quals"}: {m.breakdown.qualScore}/15
                      </span>
                      <span>
                        {locale === "hi" ? "अनुभव" : "Exp"}: {m.breakdown.expScore}/20
                      </span>
                      <span>
                        {locale === "hi" ? "रेटिंग" : "Rating"}: {m.breakdown.ratingScore}/20
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isAssigned ? (
                      <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                        <UserCheck className="w-4 h-4" />
                        <span>
                          {locale === "hi"
                            ? `${selectedCourse?.code} में नियुक्त`
                            : `Assigned to ${selectedCourse?.code}`}
                        </span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={assigningId === m.trainerId || !selectedCourseId}
                        onClick={() => handleAssignTrainer(m.trainerId)}
                        className="px-4 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {assigningId === m.trainerId
                          ? locale === "hi"
                            ? "नियुक्त हो रहा है..."
                            : "Assigning..."
                          : locale === "hi"
                          ? `${selectedCourse?.code ?? "पाठ्यक्रम"} में नियुक्त करें`
                          : `Assign to ${selectedCourse?.code ?? "Course"}`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: HOMEPAGE CMS */}
      {activeTab === "CMS" && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveNotice}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#0c2d57]">
                <Megaphone className="w-5 h-5 text-[#ea580c]" />
                <h2 className="font-bold text-base">
                  {editingNoticeId
                    ? locale === "hi"
                      ? "होमपेज सूचना संपादित करें"
                      : "Edit Homepage Notice"
                    : locale === "hi"
                    ? "होमपेज सूचना प्रकाशित करें"
                    : "Publish Homepage Notice"}
                </h2>
              </div>
              {editingNoticeId && (
                <button
                  type="button"
                  onClick={resetCmsForm}
                  className="text-xs text-slate-500 hover:underline cursor-pointer"
                >
                  {locale === "hi" ? "संपादन रद्द करें" : "Cancel Edit"}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi" ? "श्रेणी" : "Category"}
                </label>
                <select
                  value={noticeCategory}
                  onChange={(e) =>
                    setNoticeCategory(e.target.value as NoticeRow["category"])
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="ANNOUNCEMENT">
                    {formatEnumLabel("ANNOUNCEMENT", locale)}
                  </option>
                  <option value="NOTIFICATION">
                    {formatEnumLabel("NOTIFICATION", locale)}
                  </option>
                  <option value="ACHIEVEMENT">
                    {formatEnumLabel("ACHIEVEMENT", locale)}
                  </option>
                  <option value="NEW_CONTENT">
                    {formatEnumLabel("NEW_CONTENT", locale)}
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {locale === "hi" ? "बैज लेबल" : "Badge Label"}
                </label>
                <input
                  type="text"
                  value={noticeBadge}
                  onChange={(e) => setNoticeBadge(e.target.value)}
                  placeholder={
                    locale === "hi" ? "उदा., MoES परिपत्र" : "e.g., MoES Circular"
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                {locale === "hi" ? "शीर्षक (अंग्रेज़ी)" : "Title (English)"}
              </label>
              <input
                type="text"
                required
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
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
                value={noticeTitleHi}
                onChange={(e) => setNoticeTitleHi(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                {locale === "hi" ? "सारांश (अंग्रेज़ी)" : "Summary (English)"}
              </label>
              <textarea
                required
                rows={2}
                value={noticeSummary}
                onChange={(e) => setNoticeSummary(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                {locale === "hi"
                  ? "सारांश (हिंदी — वैकल्पिक)"
                  : "Summary (Hindi — optional)"}
              </label>
              <textarea
                rows={2}
                value={noticeSummaryHi}
                onChange={(e) => setNoticeSummaryHi(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={noticePinned}
                onChange={(e) => setNoticePinned(e.target.checked)}
                className="accent-[#0c2d57]"
              />
              <span>
                {locale === "hi"
                  ? "होमपेज बुलेटिन में सबसे ऊपर पिन करें"
                  : "Pin to top of Homepage Bulletin"}
              </span>
            </label>

            {cmsMsg && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">
                {cmsMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={savingNotice}
              className="w-full py-2.5 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {savingNotice
                ? locale === "hi"
                  ? "सहेजा जा रहा है..."
                  : "Saving..."
                : editingNoticeId
                ? locale === "hi"
                  ? "सूचना अपडेट करें"
                  : "Update Notice"
                : locale === "hi"
                ? "होमपेज पर प्रकाशित करें"
                : "Publish to Homepage"}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="font-bold text-base text-[#0c2d57]">
              {locale === "hi"
                ? `लाइव होमपेज सूचनाएं (${notices.length})`
                : `Live Homepage Notices (${notices.length})`}
            </h2>
            <div className="space-y-3">
              {notices.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-slate-200 p-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0c2d57] text-[11px] font-bold">
                        {formatEnumLabel(n.category, locale)}
                      </span>
                      {n.isPinned && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#ea580c]">
                          <Pin className="w-3 h-3" /> Pinned
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-sm text-slate-900">
                      {locale === "hi" ? n.titleHi : n.title}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      {locale === "hi" ? n.summaryHi : n.summary}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNoticeId(n.id);
                        setNoticeCategory(n.category);
                        setNoticeTitle(n.title);
                        setNoticeTitleHi(n.titleHi);
                        setNoticeSummary(n.summary);
                        setNoticeSummaryHi(n.summaryHi);
                        setNoticeBadge(n.badge);
                        setNoticePinned(n.isPinned);
                      }}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      title="Edit notice"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteNotice(n.id)}
                      className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                      title="Delete notice"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
