import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { aggregateMonitoringRows, parseViolationLogs } from "@/lib/format";
import { prisma } from "@/lib/prisma";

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

  const monitoring = aggregateMonitoringRows(trainees, submissions, isExpired);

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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINER", "ADMIN"]);
  if (errorResponse || !user) return errorResponse!;

  const { id } = await context.params;
  const existing = await prisma.assessment.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Assessment not found." },
      { status: 404 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const data: {
    title?: string;
    titleHi?: string;
    deadline?: Date | null;
    passingScore?: number;
    durationMin?: number;
    enableProctoring?: boolean;
    requireWebcam?: boolean;
    maxAttempts?: number;
  } = {};

  if (body.title !== undefined) {
    const t = String(body.title).trim();
    if (!t) {
      return NextResponse.json(
        { error: "Title cannot be empty." },
        { status: 400 }
      );
    }
    data.title = t;
    if (body.titleHi === undefined && existing.titleHi === existing.title) {
      data.titleHi = t;
    }
  }
  if (body.titleHi !== undefined) {
    data.titleHi = String(body.titleHi).trim() || data.title || existing.titleHi;
  }
  if (body.deadline !== undefined) {
    if (!body.deadline) {
      data.deadline = null;
    } else {
      const parsed = new Date(String(body.deadline));
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json(
          { error: "Invalid deadline date/time." },
          { status: 400 }
        );
      }
      data.deadline = parsed;
    }
  }
  if (body.passingScore !== undefined) {
    data.passingScore = Math.min(
      100,
      Math.max(10, Number.parseInt(String(body.passingScore), 10) || 70)
    );
  }
  if (body.durationMin !== undefined) {
    data.durationMin = Math.max(
      5,
      Math.min(180, Number.parseInt(String(body.durationMin), 10) || 15)
    );
  }
  if (body.enableProctoring !== undefined) {
    data.enableProctoring = Boolean(body.enableProctoring);
  }
  if (body.requireWebcam !== undefined) {
    data.requireWebcam = Boolean(body.requireWebcam);
  }
  if (body.maxAttempts !== undefined) {
    data.maxAttempts = Math.min(
      5,
      Math.max(1, Number.parseInt(String(body.maxAttempts), 10) || 2)
    );
  }

  const updated = await prisma.assessment.update({
    where: { id },
    data,
    include: {
      course: { select: { id: true, code: true, title: true } },
      _count: { select: { questions: true, submissions: true } },
    },
  });

  return NextResponse.json({
    assessment: {
      ...updated,
      isExpired: Boolean(
        !updated.isBaseline && updated.deadline && new Date() > updated.deadline
      ),
    },
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINER", "ADMIN"]);
  if (errorResponse || !user) return errorResponse!;

  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const resetUserId = searchParams.get("resetUserId")?.trim();

  if (resetUserId) {
    const latest = await prisma.submission.findFirst({
      where: { assessmentId: id, userId: resetUserId },
      orderBy: { submittedAt: "desc" },
    });
    if (!latest) {
      return NextResponse.json(
        { error: "No submission found to reset for this trainee." },
        { status: 404 }
      );
    }
    await prisma.submission.delete({ where: { id: latest.id } });
    return NextResponse.json({
      ok: true,
      resetUserId,
      deletedSubmissionId: latest.id,
    });
  }

  const existing = await prisma.assessment.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Assessment not found." },
      { status: 404 }
    );
  }
  if (existing.isBaseline) {
    return NextResponse.json(
      { error: "Baseline diagnostic assessments cannot be deleted." },
      { status: 400 }
    );
  }

  await prisma.assessment.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
