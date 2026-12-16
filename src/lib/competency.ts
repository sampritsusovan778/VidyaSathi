import { prisma } from "./prisma";

export interface CompetencyStatus {
  id: string;
  code: string;
  title: string;
  titleHi: string;
  description: string;
  descriptionHi: string;
  department: string;
  targetScore: number;
  baselineScore: number | null;
  currentScore: number | null;
  gap: number;
  status: "UNASSESSED" | "CRITICAL_GAP" | "NEEDS_FOCUS" | "ON_TRACK";
  completedCourses: number;
}

export interface RecommendedCourse {
  id: string;
  code: string;
  title: string;
  titleHi: string;
  subject: string;
  subjectHi: string;
  level: string;
  durationHours: number;
  competencyCode: string | null;
  competencyTitle: string | null;
  competencyTitleHi: string | null;
  priority: "HIGH" | "MEDIUM" | "SUGGESTED";
  reasonEn: string;
  reasonHi: string;
  isEnrolled: boolean;
  progressPct: number;
}

export async function computeTraineeCompetencyProfile(userId: string) {
  const [competencies, baselineSubmission, enrollments, courseSubmissions, courses] =
    await Promise.all([
      prisma.competency.findMany({ orderBy: { code: "asc" } }),
      prisma.submission.findFirst({
        where: { userId, assessment: { isBaseline: true } },
        orderBy: { submittedAt: "desc" },
      }),
      prisma.enrollment.findMany({
        where: { userId },
        include: { course: { select: { competencyId: true } } },
      }),
      prisma.submission.findMany({
        where: { userId, assessment: { isBaseline: false } },
        include: {
          assessment: { select: { competencyId: true, courseId: true } },
        },
        orderBy: { submittedAt: "desc" },
      }),
      prisma.course.findMany({
        where: { isPublished: true },
        include: {
          competency: true,
          _count: { select: { modules: true } },
        },
        orderBy: { code: "asc" },
      }),
    ]);

  let baselineMap: Record<string, number> = {};
  if (baselineSubmission?.competencyBreakdownJson) {
    try {
      baselineMap = JSON.parse(baselineSubmission.competencyBreakdownJson);
    } catch {
      baselineMap = {};
    }
  }

  const enrollmentByCourse = new Map(
    enrollments.map((e) => [e.courseId, e])
  );

  const competencyResults: CompetencyStatus[] = competencies.map((comp) => {
    const baseScore =
      typeof baselineMap[comp.id] === "number" ? baselineMap[comp.id] : null;

    const completedCount = enrollments.filter(
      (e) => e.course.competencyId === comp.id && e.status === "COMPLETED"
    ).length;

    const bestQuizForComp = courseSubmissions.find(
      (s) => s.assessment.competencyId === comp.id && s.passed
    );

    let currentScore = baseScore;
    if (completedCount > 0 || bestQuizForComp) {
      const courseBoost = completedCount * 20;
      const quizFloor = bestQuizForComp ? bestQuizForComp.scorePct : 0;
      const start = baseScore ?? 50;
      currentScore = Math.min(100, Math.max(start + courseBoost, quizFloor));
    }

    const gap =
      currentScore === null ? comp.targetScore : Math.max(0, comp.targetScore - currentScore);

    let status: CompetencyStatus["status"] = "UNASSESSED";
    if (currentScore !== null) {
      if (currentScore >= comp.targetScore) status = "ON_TRACK";
      else if (comp.targetScore - currentScore >= 25) status = "CRITICAL_GAP";
      else status = "NEEDS_FOCUS";
    }

    return {
      id: comp.id,
      code: comp.code,
      title: comp.title,
      titleHi: comp.titleHi,
      description: comp.description,
      descriptionHi: comp.descriptionHi,
      department: comp.department,
      targetScore: comp.targetScore,
      baselineScore: baseScore,
      currentScore,
      gap,
      status,
      completedCourses: completedCount,
    };
  });

  const compMap = new Map(competencyResults.map((c) => [c.id, c]));

  const recommendations: RecommendedCourse[] = courses
    .map((course) => {
      const enr = enrollmentByCourse.get(course.id);
      const compStatus = course.competencyId
        ? compMap.get(course.competencyId)
        : undefined;

      let priority: RecommendedCourse["priority"] = "SUGGESTED";
      let reasonEn = "Core IMD capacity-building track.";
      let reasonHi = "मुख्य आईएमडी क्षमता-निर्माण पाठ्यक्रम।";

      if (compStatus && compStatus.currentScore !== null) {
        if (compStatus.status === "CRITICAL_GAP") {
          priority = "HIGH";
          reasonEn = `Addresses a ${compStatus.gap}% skill gap in ${compStatus.title} (Target ${compStatus.targetScore}%).`;
          reasonHi = `${compStatus.titleHi} में ${compStatus.gap}% कौशल अंतर को दूर करता है (लक्ष्य ${compStatus.targetScore}%)।`;
        } else if (compStatus.status === "NEEDS_FOCUS") {
          priority = "MEDIUM";
          reasonEn = `Bridges ${compStatus.gap}% gap to reach ${compStatus.targetScore}% benchmark.`;
          reasonHi = `${compStatus.targetScore}% मानक तक पहुंचने के लिए ${compStatus.gap}% अंतर पूरा करता है।`;
        } else {
          reasonEn = `Reinforces mastered competency (${compStatus.currentScore}%).`;
          reasonHi = `अर्जित दक्षता (${compStatus.currentScore}%) को सुदृढ़ करता है।`;
        }
      }

      return {
        course: {
          id: course.id,
          code: course.code,
          title: course.title,
          titleHi: course.titleHi,
          subject: course.subject,
          subjectHi: course.subjectHi,
          level: course.level,
          durationHours: course.durationHours,
          competencyCode: course.competency?.code ?? null,
          competencyTitle: course.competency?.title ?? null,
          competencyTitleHi: course.competency?.titleHi ?? null,
          priority,
          reasonEn,
          reasonHi,
          isEnrolled: Boolean(enr),
          progressPct: enr?.progressPct ?? 0,
        },
        gapSort: compStatus?.gap ?? 0,
        completedSort: enr?.status === "COMPLETED" ? 1 : 0,
      };
    })
    .sort((a, b) => {
      if (a.completedSort !== b.completedSort) {
        return a.completedSort - b.completedSort;
      }
      return b.gapSort - a.gapSort;
    })
    .map((entry) => entry.course);

  return {
    hasBaseline: Boolean(baselineSubmission),
    baselineScore: baselineSubmission?.scorePct ?? null,
    baselineDate: baselineSubmission?.submittedAt.toISOString() ?? null,
    competencies: competencyResults,
    recommendations,
  };
}
