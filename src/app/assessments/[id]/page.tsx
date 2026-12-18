import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AssessmentPlayerClient } from "@/components/AssessmentPlayerClient";

function parseViolationLogs(
  raw: string | null | undefined
): Array<{ timestamp: string; type: string; message: string }> {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const dynamic = "force-dynamic";

export default async function AssessmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");

  const { id } = await params;

  const assessment = await prisma.assessment.findUnique({
    where: { id },
    include: {
      course: { select: { id: true, code: true, title: true, titleHi: true } },
      competency: { select: { id: true, code: true, title: true, titleHi: true } },
      questions: {
        orderBy: { orderIndex: "asc" },
        include: {
          competency: { select: { id: true, code: true, title: true, titleHi: true } },
        },
      },
    },
  });

  if (!assessment) notFound();

  const isExpired = Boolean(
    !assessment.isBaseline &&
      assessment.deadline &&
      new Date() > assessment.deadline
  );

  let latestSubmission: {
    id: string;
    scorePct: number;
    passed: boolean;
    answers: Record<string, number>;
    submittedAt: string;
    violationCount: number;
    proctoringStatus: string;
    autoSubmitted: boolean;
    webcamActive: boolean;
    violationLogs: Array<{ timestamp: string; type: string; message: string }>;
  } | null = null;
  let attemptsUsed = 0;
  let hasPassed = false;
  let monitoring: Array<{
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
    proctoringStatus: string | null;
    violationCount: number;
    autoSubmitted: boolean;
    webcamActive: boolean;
    violationLogs: Array<{ timestamp: string; type: string; message: string }>;
  }> = [];

  if (user.role === "TRAINEE") {
    const traineeSubs = await prisma.submission.findMany({
      where: { userId: user.id, assessmentId: assessment.id },
      orderBy: { submittedAt: "desc" },
    });
    attemptsUsed = traineeSubs.length;
    hasPassed = traineeSubs.some((s) => s.passed);
    const sub = traineeSubs[0] ?? null;
    if (sub) {
      latestSubmission = {
        id: sub.id,
        scorePct: sub.scorePct,
        passed: sub.passed,
        answers: JSON.parse(sub.answersJson) as Record<string, number>,
        submittedAt: sub.submittedAt.toISOString(),
        violationCount: sub.violationCount,
        proctoringStatus: sub.proctoringStatus,
        autoSubmitted: sub.autoSubmitted,
        webcamActive: sub.webcamActive,
        violationLogs: parseViolationLogs(sub.violationLogsJson),
      };
    }
  } else {
    const [trainees, submissions] = await Promise.all([
      prisma.user.findMany({
        where: { role: "TRAINEE", approvalStatus: "APPROVED" },
        orderBy: { name: "asc" },
      }),
      prisma.submission.findMany({
        where: { assessmentId: assessment.id },
        orderBy: { submittedAt: "desc" },
      }),
    ]);

    const subMap = new Map<string, (typeof submissions)[number]>();
    for (const s of submissions) {
      if (!subMap.has(s.userId)) subMap.set(s.userId, s);
    }

    monitoring = trainees.map((t) => {
      const s = subMap.get(t.id);
      return {
        userId: t.id,
        name: t.name,
        nameHi: t.nameHi,
        email: t.email,
        department: t.department,
        cadre: t.cadre,
        status: s ? "SUBMITTED" : isExpired ? "MISSED_DEADLINE" : "PENDING",
        scorePct: s?.scorePct ?? null,
        passed: s?.passed ?? null,
        submittedAt: s?.submittedAt.toISOString() ?? null,
        proctoringStatus: s?.proctoringStatus ?? null,
        violationCount: s?.violationCount ?? 0,
        autoSubmitted: s?.autoSubmitted ?? false,
        webcamActive: s?.webcamActive ?? false,
        violationLogs: s ? parseViolationLogs(s.violationLogsJson) : [],
      };
    });
  }

  const revealAnswers =
    user.role !== "TRAINEE" ||
    (assessment.isBaseline
      ? Boolean(latestSubmission)
      : Boolean(
          hasPassed || attemptsUsed >= assessment.maxAttempts || isExpired
        ));

  return (
    <AssessmentPlayerClient
      userRole={user.role}
      assessment={{
        id: assessment.id,
        title: assessment.title,
        titleHi: assessment.titleHi,
        subject: assessment.subject,
        subjectHi: assessment.subjectHi,
        description: assessment.description,
        isBaseline: assessment.isBaseline,
        passingScore: assessment.passingScore,
        durationMin: assessment.durationMin,
        deadline: assessment.deadline ? assessment.deadline.toISOString() : null,
        isExpired,
        enableProctoring: assessment.enableProctoring,
        requireWebcam: assessment.requireWebcam,
        maxAttempts: assessment.maxAttempts,
        attemptsUsed,
        courseId: assessment.courseId,
        courseTitle: assessment.course?.title ?? null,
        courseTitleHi: assessment.course?.titleHi ?? null,
        questions: assessment.questions.map((q) => ({
          id: q.id,
          orderIndex: q.orderIndex,
          prompt: q.prompt,
          promptHi: q.promptHi,
          options: JSON.parse(q.optionsJson) as string[],
          optionsHi: JSON.parse(q.optionsHiJson) as string[],
          competencyTitle: q.competency?.title ?? null,
          competencyTitleHi: q.competency?.titleHi ?? null,
          correctIndex: revealAnswers ? q.correctIndex : null,
          explanation: revealAnswers ? q.explanation : null,
        })),
      }}
      initialSubmission={latestSubmission}
      monitoring={monitoring}
    />
  );
}
