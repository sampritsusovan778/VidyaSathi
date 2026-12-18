import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { user, errorResponse } = await requireApprovedUser();
  if (errorResponse || !user) return errorResponse!;

  const now = new Date();
  const assessments = await prisma.assessment.findMany({
    include: {
      course: { select: { id: true, code: true, title: true, titleHi: true } },
      competency: { select: { id: true, code: true, title: true, titleHi: true } },
      _count: { select: { questions: true, submissions: true } },
      submissions:
        user.role === "TRAINEE"
          ? {
              where: { userId: user.id },
              orderBy: { submittedAt: "desc" },
              take: 1,
            }
          : {
              select: { id: true, userId: true, scorePct: true, passed: true },
            },
    },
    orderBy: [{ isBaseline: "desc" }, { deadline: "asc" }],
  });

  return NextResponse.json({
    assessments: assessments.map((a) => ({
      ...a,
      isExpired: Boolean(!a.isBaseline && a.deadline && now > a.deadline),
    })),
  });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINER", "ADMIN"]);
  if (errorResponse || !user) return errorResponse!;

  const body = await request.json().catch(() => ({}));
  const title = String(body.title ?? "").trim();
  const titleHi = String(body.titleHi ?? title).trim();
  const subject = String(body.subject ?? "").trim();
  const subjectHi = String(body.subjectHi ?? subject).trim();
  const description = String(body.description ?? "").trim();
  const passingScore = Math.min(
    100,
    Math.max(10, Number.parseInt(String(body.passingScore ?? "70"), 10) || 70)
  );
  const durationMin = Math.max(
    5,
    Number.parseInt(String(body.durationMin ?? "15"), 10) || 15
  );
  const enableProctoring =
    body.enableProctoring !== undefined ? Boolean(body.enableProctoring) : true;
  const requireWebcam =
    body.requireWebcam !== undefined ? Boolean(body.requireWebcam) : true;
  const maxAttempts = Math.min(
    5,
    Math.max(1, Number.parseInt(String(body.maxAttempts ?? "2"), 10) || 2)
  );
  const deadlineRaw = body.deadline ? String(body.deadline).trim() : "";
  const courseId = body.courseId ? String(body.courseId).trim() : null;
  const competencyId = body.competencyId
    ? String(body.competencyId).trim()
    : null;
  const questionsInput = Array.isArray(body.questions) ? body.questions : [];

  if (!title || !subject || !deadlineRaw || questionsInput.length === 0) {
    return NextResponse.json(
      {
        error:
          "Title, subject, strict deadline, and at least one MCQ question are required.",
      },
      { status: 400 }
    );
  }

  const deadline = new Date(deadlineRaw);
  if (Number.isNaN(deadline.getTime())) {
    return NextResponse.json(
      { error: "Invalid deadline date/time." },
      { status: 400 }
    );
  }

  type MappedQuestion = {
    orderIndex: number;
    competencyId: string | null;
    prompt: string;
    promptHi: string;
    optionsJson: string;
    optionsHiJson: string;
    correctIndex: number;
    explanation: string | null;
  };

  const validQuestions: MappedQuestion[] = questionsInput
    .map((q: Record<string, unknown>, idx: number): MappedQuestion | null => {
      const prompt = String(q.prompt ?? "").trim();
      const promptHi = String(q.promptHi ?? prompt).trim();
      const options = Array.isArray(q.options)
        ? q.options.map((o) => String(o ?? "").trim()).filter(Boolean)
        : [];
      const optionsHi = Array.isArray(q.optionsHi)
        ? q.optionsHi.map((o) => String(o ?? "").trim()).filter(Boolean)
        : options;
      const correctIndex = Number.parseInt(String(q.correctIndex ?? "0"), 10);
      const explanation = q.explanation ? String(q.explanation).trim() : null;

      if (!prompt || options.length < 2) return null;
      const safeIndex =
        correctIndex >= 0 && correctIndex < options.length ? correctIndex : 0;

      return {
        orderIndex: idx + 1,
        competencyId: competencyId || null,
        prompt,
        promptHi: promptHi || prompt,
        optionsJson: JSON.stringify(options),
        optionsHiJson: JSON.stringify(
          optionsHi.length === options.length ? optionsHi : options
        ),
        correctIndex: safeIndex,
        explanation,
      };
    })
    .filter((q: MappedQuestion | null): q is MappedQuestion => q !== null);

  if (validQuestions.length === 0) {
    return NextResponse.json(
      { error: "Each question must include a prompt and at least 2 options." },
      { status: 400 }
    );
  }

  const assessment = await prisma.assessment.create({
    data: {
      title,
      titleHi: titleHi || title,
      subject,
      subjectHi: subjectHi || subject,
      description:
        description || `Subject-wise MCQ assessment for ${subject}.`,
      isBaseline: false,
      passingScore,
      durationMin,
      enableProctoring,
      requireWebcam,
      maxAttempts,
      deadline,
      courseId: courseId || null,
      competencyId: competencyId || null,
      questions: {
        create: validQuestions,
      },
    },
    include: {
      course: { select: { id: true, code: true, title: true } },
      _count: { select: { questions: true } },
    },
  });

  return NextResponse.json({ assessment }, { status: 201 });
}
