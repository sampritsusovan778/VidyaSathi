import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export interface ViolationLogEntry {
  timestamp: string;
  type: string;
  message: string;
}

function parseViolationLogs(raw: string | null | undefined): ViolationLogEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApprovedUser();
  if (errorResponse || !user) return errorResponse!;

  const { id } = await context.params;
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

  if (!assessment) {
    return NextResponse.json(
      { error: "Assessment not found." },
      { status: 404 }
    );
  }

  const isExpired = Boolean(
    !assessment.isBaseline &&
      assessment.deadline &&
      new Date() > assessment.deadline
  );

  if (user.role === "TRAINEE") {
    const traineeSubmissions = await prisma.submission.findMany({
      where: { userId: user.id, assessmentId: assessment.id },
      orderBy: { submittedAt: "desc" },
    });

    const attemptsUsed = traineeSubmissions.length;
    const latestSubmission = traineeSubmissions[0] ?? null;
    const hasPassed = traineeSubmissions.some((s) => s.passed);
    const canRevealAnswers = assessment.isBaseline
      ? Boolean(latestSubmission)
      : Boolean(hasPassed || attemptsUsed >= assessment.maxAttempts || isExpired);

    return NextResponse.json({
      assessment: {
        ...assessment,
        isExpired,
        attemptsUsed,
        questions: assessment.questions.map((q) => ({
          id: q.id,
          orderIndex: q.orderIndex,
          prompt: q.prompt,
          promptHi: q.promptHi,
          options: JSON.parse(q.optionsJson) as string[],
          optionsHi: JSON.parse(q.optionsHiJson) as string[],
          competency: q.competency,
          ...(canRevealAnswers
            ? { correctIndex: q.correctIndex, explanation: q.explanation }
            : {}),
        })),
      },
      attemptsUsed,
      maxAttempts: assessment.maxAttempts,
      submission: latestSubmission
        ? {
            ...latestSubmission,
            violationLogs: parseViolationLogs(latestSubmission.violationLogsJson),
          }
        : null,
    });
  }

  // Trainer & Admin receive trainee participation & score monitoring table
  const [trainees, submissions] = await Promise.all([
    prisma.user.findMany({
      where: { role: "TRAINEE", approvalStatus: "APPROVED" },
      select: {
        id: true,
        name: true,
        nameHi: true,
        email: true,
        department: true,
        cadre: true,
        employeeCode: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.submission.findMany({
      where: { assessmentId: assessment.id },
      orderBy: { submittedAt: "desc" },
    }),
  ]);

  const submissionByUser = new Map<string, (typeof submissions)[number]>();
  for (const sub of submissions) {
    if (!submissionByUser.has(sub.userId)) {
      submissionByUser.set(sub.userId, sub);
    }
  }

  const monitoring = trainees.map((t) => {
    const sub = submissionByUser.get(t.id);
    return {
      userId: t.id,
      name: t.name,
      nameHi: t.nameHi,
      email: t.email,
      department: t.department,
      cadre: t.cadre,
      employeeCode: t.employeeCode,
      status: sub
        ? "SUBMITTED"
        : isExpired
        ? "MISSED_DEADLINE"
        : "PENDING",
      scorePct: sub?.scorePct ?? null,
      passed: sub?.passed ?? null,
      submittedAt: sub?.submittedAt.toISOString() ?? null,
      proctoringStatus: sub?.proctoringStatus ?? null,
      violationCount: sub?.violationCount ?? 0,
      autoSubmitted: sub?.autoSubmitted ?? false,
      webcamActive: sub?.webcamActive ?? false,
      violationLogs: sub ? parseViolationLogs(sub.violationLogsJson) : [],
    };
  });

  return NextResponse.json({
    assessment: {
      ...assessment,
      isExpired,
      questions: assessment.questions.map((q) => ({
        id: q.id,
        orderIndex: q.orderIndex,
        prompt: q.prompt,
        promptHi: q.promptHi,
        options: JSON.parse(q.optionsJson) as string[],
        optionsHi: JSON.parse(q.optionsHiJson) as string[],
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        competency: q.competency,
      })),
    },
    monitoring,
  });
}
