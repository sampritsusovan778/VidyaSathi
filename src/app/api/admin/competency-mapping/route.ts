import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { rankTrainersForTopic } from "@/lib/competency-mapping";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { errorResponse } = await requireApprovedUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject") ?? undefined;
  const keywords = searchParams.get("keywords") ?? undefined;
  const courseId = searchParams.get("courseId") ?? undefined;

  const result = await rankTrainersForTopic({ subject, keywords, courseId });
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const { errorResponse } = await requireApprovedUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const courseId = String(body.courseId ?? "").trim();
  const trainerId = String(body.trainerId ?? "").trim();

  if (!courseId || !trainerId) {
    return NextResponse.json(
      { error: "courseId and trainerId are required." },
      { status: 400 }
    );
  }

  const trainer = await prisma.user.findUnique({
    where: { id: trainerId },
    select: { id: true, role: true, approvalStatus: true, name: true },
  });

  if (!trainer || trainer.role !== "TRAINER" || trainer.approvalStatus !== "APPROVED") {
    return NextResponse.json(
      { error: "Selected user must be an APPROVED Trainer." },
      { status: 400 }
    );
  }

  const updatedCourse = await prisma.course.update({
    where: { id: courseId },
    data: { trainerId },
    include: {
      trainer: { select: { id: true, name: true, nameHi: true } },
    },
  });

  return NextResponse.json({ course: updatedCourse });
}
