import { prisma } from "./prisma";
import { parseViolationLogs } from "./format";

export async function getAdminAnalytics() {
  const [
    users,
    courses,
    competencies,
    enrollments,
    submissions,
    certificates,
    assessments,
  ] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        role: true,
        approvalStatus: true,
        department: true,
        departmentHi: true,
      },
    }),
    prisma.course.findMany({
      where: { isPublished: true },
      include: {
        competency: { select: { id: true, code: true, title: true, titleHi: true } },
        trainer: { select: { name: true, nameHi: true } },
      },
      orderBy: { code: "asc" },
    }),
    prisma.competency.findMany({ orderBy: { code: "asc" } }),
    prisma.enrollment.findMany({
      include: {
        user: { select: { id: true, department: true } },
        course: { select: { id: true, code: true, competencyId: true } },
      },
    }),
    prisma.submission.findMany({
      include: {
        user: { select: { id: true, name: true, nameHi: true, department: true } },
        assessment: {
          select: {
            id: true,
            title: true,
            titleHi: true,
            subject: true,
            isBaseline: true,
            courseId: true,
            competencyId: true,
          },
        },
      },
      orderBy: { submittedAt: "desc" },
    }),
    prisma.certificate.findMany({
      include: {
        user: { select: { id: true, department: true } },
        course: { select: { id: true, code: true, competencyId: true } },
      },
    }),
    prisma.assessment.findMany({
      where: { isBaseline: false },
      select: { id: true, title: true, subject: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const approvedTrainees = users.filter(
    (u) => u.role === "TRAINEE" && u.approvalStatus === "APPROVED"
  );
  const pendingApprovals = users.filter(
    (u) => u.approvalStatus === "PENDING"
  ).length;
  const completedEnrollments = enrollments.filter(
    (e) => e.status === "COMPLETED"
  ).length;
  const completionRatePct =
    enrollments.length > 0
      ? Math.round((completedEnrollments / enrollments.length) * 100)
      : 0;

  const passedSubmissions = submissions.filter((s) => s.passed).length;
  const assessmentPassRatePct =
    submissions.length > 0
      ? Math.round((passedSubmissions / submissions.length) * 100)
      : 0;
  const avgAssessmentScorePct =
    submissions.length > 0
      ? Math.round(
          submissions.reduce((sum, s) => sum + s.scorePct, 0) /
            submissions.length
        )
      : 0;

  // Course-wise Chart Data
  const courseStats = courses.map((c) => {
    const cEnrollments = enrollments.filter((e) => e.courseId === c.id);
    const cCompleted = cEnrollments.filter((e) => e.status === "COMPLETED").length;
    const cCerts = certificates.filter((cert) => cert.courseId === c.id).length;
    const cSubs = submissions.filter((s) => s.assessment.courseId === c.id);
    const avgScore =
      cSubs.length > 0
        ? Math.round(cSubs.reduce((acc, s) => acc + s.scorePct, 0) / cSubs.length)
        : 0;

    return {
      id: c.id,
      code: c.code,
      title: c.title,
      titleHi: c.titleHi,
      subject: c.subject,
      enrolled: cEnrollments.length,
      completed: cCompleted,
      certificates: cCerts,
      avgScore,
    };
  });

  // Enrollment Status Breakdown
  const enrollmentStatusData = [
    {
      name: "Completed",
      value: enrollments.filter((e) => e.status === "COMPLETED").length,
    },
    {
      name: "In Progress",
      value: enrollments.filter((e) => e.status === "IN_PROGRESS").length,
    },
    {
      name: "Enrolled",
      value: enrollments.filter((e) => e.status === "ENROLLED").length,
    },
  ];

  // Assessment Participation & Pass Rate Chart Data
  const assessmentStats = assessments.map((a) => {
    const aSubs = submissions.filter((s) => s.assessmentId === a.id);
    const passCount = aSubs.filter((s) => s.passed).length;
    const avgScore =
      aSubs.length > 0
        ? Math.round(aSubs.reduce((sum, s) => sum + s.scorePct, 0) / aSubs.length)
        : 0;
    return {
      id: a.id,
      name: a.subject,
      title: a.title,
      submissions: aSubs.length,
      passRate: aSubs.length > 0 ? Math.round((passCount / aSubs.length) * 100) : 0,
      avgScore,
    };
  });

  // Live Division × Competency Heatmap
  const divisions = Array.from(
    new Set(approvedTrainees.map((t) => t.department))
  ).sort();

  const latestBaselineByUser = new Map<string, Record<string, number>>();
  for (const s of submissions) {
    if (
      s.assessment.isBaseline &&
      s.competencyBreakdownJson &&
      !latestBaselineByUser.has(s.userId)
    ) {
      try {
        latestBaselineByUser.set(
          s.userId,
          JSON.parse(s.competencyBreakdownJson)
        );
      } catch {
        // skip malformed JSON
      }
    }
  }

  const heatmap = divisions.map((division) => {
    const divTrainees = approvedTrainees.filter(
      (t) => t.department === division
    );

    const cells = competencies.map((comp) => {
      const scores: number[] = [];
      let completedInComp = 0;

      for (const trainee of divTrainees) {
        const baselineMap = latestBaselineByUser.get(trainee.id);
        const baseVal =
          baselineMap && typeof baselineMap[comp.id] === "number"
            ? baselineMap[comp.id]
            : null;

        const completedCoursesCount = enrollments.filter(
          (e) =>
            e.userId === trainee.id &&
            e.course.competencyId === comp.id &&
            e.status === "COMPLETED"
        ).length;

        const certEarned = certificates.some(
          (cert) =>
            cert.userId === trainee.id && cert.course.competencyId === comp.id
        );

        const quizSub = submissions.find(
          (s) =>
            s.userId === trainee.id &&
            !s.assessment.isBaseline &&
            s.assessment.competencyId === comp.id &&
            s.passed
        );

        if (completedCoursesCount > 0 || certEarned) {
          completedInComp += 1;
        }

        if (baseVal !== null || completedCoursesCount > 0 || quizSub) {
          const floor = baseVal ?? 50;
          const boost = completedCoursesCount * 20 + (certEarned ? 10 : 0);
          const quizFloor = quizSub ? quizSub.scorePct : 0;
          scores.push(Math.min(100, Math.max(floor + boost, quizFloor)));
        }
      }

      const avgScore =
        scores.length > 0
          ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
          : null;

      return {
        competencyId: comp.id,
        competencyCode: comp.code,
        competencyTitle: comp.title,
        competencyTitleHi: comp.titleHi,
        targetScore: comp.targetScore,
        avgScore,
        assessedCount: scores.length,
        completedCount: completedInComp,
      };
    });

    return {
      division,
      traineeCount: divTrainees.length,
      cells,
    };
  });

  const autoSubmittedCount = submissions.filter(
    (s) => s.autoSubmitted || s.proctoringStatus === "AUTO_SUBMITTED"
  ).length;
  const flaggedCount = submissions.filter(
    (s) =>
      !s.autoSubmitted &&
      s.proctoringStatus !== "AUTO_SUBMITTED" &&
      (s.proctoringStatus === "FLAGGED" || s.violationCount > 0)
  ).length;
  const cleanCount = submissions.length - autoSubmittedCount - flaggedCount;
  const webcamVerifiedCount = submissions.filter((s) => s.webcamActive).length;

  const recentIncidents = submissions
    .filter(
      (s) =>
        s.proctoringStatus !== "CLEAN" || s.autoSubmitted || s.violationCount > 0
    )
    .slice(0, 10)
    .map((s) => ({
      id: s.id,
      traineeName: s.user.name,
      traineeNameHi: s.user.nameHi,
      department: s.user.department,
      assessmentId: s.assessment.id,
      assessmentTitle: s.assessment.title,
      assessmentTitleHi: s.assessment.titleHi,
      scorePct: s.scorePct,
      proctoringStatus: s.proctoringStatus,
      violationCount: s.violationCount,
      submittedAt: s.submittedAt.toISOString(),
      violationLogs: parseViolationLogs(s.violationLogsJson),
    }));

  return {
    kpis: {
      totalUsers: users.length,
      approvedTrainees: approvedTrainees.length,
      pendingApprovals,
      totalCourses: courses.length,
      totalEnrollments: enrollments.length,
      completedEnrollments,
      completionRatePct,
      totalCertificates: certificates.length,
      totalSubmissions: submissions.length,
      assessmentPassRatePct,
      avgAssessmentScorePct,
    },
    proctoringSummary: {
      totalProctoredSubmissions: submissions.length,
      cleanCount,
      flaggedCount,
      autoSubmittedCount,
      webcamVerifiedCount,
      recentIncidents,
    },
    courseStats,
    enrollmentStatusData,
    assessmentStats,
    competencies: competencies.map((c) => ({
      id: c.id,
      code: c.code,
      title: c.title,
      titleHi: c.titleHi,
      targetScore: c.targetScore,
    })),
    heatmap,
  };
}
