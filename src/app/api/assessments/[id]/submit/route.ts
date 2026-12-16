import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { maybeIssueCourseCertificate } from "@/lib/certificates";
import { computeTraineeCompetencyProfile } from "@/lib/competency";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINEE"]);
  if (errorResponse || !user) return errorResponse!;

  const { id } = await context.params;
  const assessment = await prisma.assessment.findUnique({
    where: { id },
    include: {
      questions: { orderBy: { orderIndex: "asc" } },
    },
  });

  if (!assessment) {
    return NextResponse.json(
      { error: "Assessment not found." },
      { status: 404 }
    );
  }

  // Strict deadline enforcement on non-baseline timed assessments
  if (
    !assessment.isBaseline &&
    assessment.deadline &&
    new Date() > assessment.deadline
  ) {
    return NextResponse.json(
      {
        error:
          "Assessment deadline has expired. Submissions are automatically locked.",
      },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const answersInput =
    body.answers && typeof body.answers === "object" ? body.answers : {};

  if (assessment.questions.length === 0) {
    return NextResponse.json(
      { error: "Assessment has no questions." },
      { status: 400 }
    );
  }

  let correctCount = 0;
  const compStats = new Map<string, { correct: number; total: number }>();

  const review = assessment.questions.map((q, index) => {
    const rawSelected =
      answersInput[q.id] ?? answersInput[String(index)] ?? -1;
    const selectedIndex = Number.parseInt(String(rawSelected), 10);
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) correctCount += 1;

    if (q.competencyId) {
      const current = compStats.get(q.competencyId) ?? {
        correct: 0,
        total: 0,
      };
      current.total += 1;
      if (isCorrect) current.correct += 1;
      compStats.set(q.competencyId, current);
    }

    return {
      questionId: q.id,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const scorePct = Math.round(
    (correctCount / assessment.questions.length) * 100
  );
  const passed = scorePct >= assessment.passingScore;

  let competencyBreakdownJson: string | null = null;
  if (assessment.isBaseline) {
    const breakdown: Record<string, number> = {};
    for (const [compId, stat] of compStats.entries()) {
      breakdown[compId] = Math.round((stat.correct / stat.total) * 100);
    }
    competencyBreakdownJson = JSON.stringify(breakdown);
  }

  const submission = await prisma.submission.create({
    data: {
      userId: user.id,
      assessmentId: assessment.id,
      answersJson: JSON.stringify(answersInput),
      scorePct,
      competencyBreakdownJson,
      passed,
    },
  });

  if (assessment.isBaseline) {
    await prisma.traineeProfile.upsert({
      where: { userId: user.id },
      update: { baselineCompleted: true },
      create: {
        userId: user.id,
        qualifications: "Meteorological Officer",
        workExperience: "IMD Service",
        interests: "Operational Meteorology",
        skills: "Weather Analysis",
        baselineCompleted: true,
      },
    });
  }

  let certificate = null;
  let certificateIssued = false;
  if (passed && assessment.courseId) {
    const certRes = await maybeIssueCourseCertificate(
      user.id,
      assessment.courseId
    );
    certificate = certRes.certificate;
    certificateIssued = certRes.issued;
  }

  const competencyProfile = await computeTraineeCompetencyProfile(user.id);

  return NextResponse.json(
    {
      submission,
      correctCount,
      totalQuestions: assessment.questions.length,
      review,
      competencyProfile,
      certificate,
      certificateIssued,
    },
    { status: 201 }
  );
}
