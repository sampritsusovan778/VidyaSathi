import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINEE"]);
  if (errorResponse || !user) return errorResponse!;

  const body = await request.json().catch(() => ({}));
  const courseId = String(body.courseId ?? "").trim();
  const rating = Number.parseInt(String(body.rating ?? "0"), 10);
  const comment = String(body.comment ?? "").trim();

  if (!courseId || rating < 1 || rating > 5 || !comment) {
    return NextResponse.json(
      { error: "Course, rating (1-5), and feedback comment are required." },
      { status: 400 }
    );
  }

  const [course, enrollment] = await Promise.all([
    prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, trainerId: true },
    }),
    prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId } },
    }),
  ]);

  if (!course) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  if (!enrollment) {
    return NextResponse.json(
      { error: "Only enrolled trainees can submit course feedback." },
      { status: 403 }
    );
  }

  const feedback = await prisma.feedback.create({
    data: {
      rating,
      comment,
      userId: user.id,
      courseId: course.id,
      trainerId: course.trainerId,
    },
    include: {
      user: { select: { name: true, nameHi: true, cadre: true } },
    },
  });

  // Recalculate and persist trainer's updated average rating
  const agg = await prisma.feedback.aggregate({
    where: { trainerId: course.trainerId },
    _avg: { rating: true },
  });

  const updatedTrainerRating = Number((agg._avg.rating ?? 4.8).toFixed(2));
  await prisma.trainerProfile.updateMany({
    where: { userId: course.trainerId },
    data: { rating: updatedTrainerRating },
  });

  return NextResponse.json(
    {
      feedback,
      updatedTrainerRating,
    },
    { status: 201 }
  );
}
