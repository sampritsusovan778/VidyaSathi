import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { maybeIssueCourseCertificate } from "@/lib/certificates";
import { prisma } from "@/lib/prisma";
import { computeTraineeCompetencyProfile } from "@/lib/competency";

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINEE"]);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json().catch(() => ({}));
    const courseId = String(body.courseId || "").trim();
    if (!courseId) {
      return NextResponse.json(
        { error: "courseId is required." },
        { status: 400 }
      );
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId, isPublished: true },
    });
    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const enrollment = await prisma.enrollment.upsert({
      where: { userId_courseId: { userId: user.id, courseId } },
      update: {},
      create: {
        userId: user.id,
        courseId,
        status: "ENROLLED",
        progressPct: 0,
        completedModuleIds: "[]",
      },
    });

    return NextResponse.json({ enrollment }, { status: 201 });
  } catch (err) {
    console.error("Enrollment POST error:", err);
    return NextResponse.json(
      { error: "Failed to enroll in course. Please try again." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireApprovedUser(["TRAINEE"]);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json().catch(() => ({}));
    const courseId = String(body.courseId || "").trim();
    const toggleModuleId = String(body.toggleModuleId || "").trim();

    if (!courseId || !toggleModuleId) {
      return NextResponse.json(
        { error: "courseId and toggleModuleId are required." },
        { status: 400 }
      );
    }

    const [enrollment, modules] = await Promise.all([
      prisma.enrollment.findUnique({
        where: { userId_courseId: { userId: user.id, courseId } },
      }),
      prisma.module.findMany({
        where: { courseId },
        select: { id: true },
      }),
    ]);

    if (!enrollment) {
      return NextResponse.json(
        { error: "You must enroll in this course first." },
        { status: 404 }
      );
    }

    const validModuleIds = new Set(modules.map((m) => m.id));
    if (!validModuleIds.has(toggleModuleId)) {
      return NextResponse.json(
        { error: "Module not found in course." },
        { status: 404 }
      );
    }

    let completedIds: string[] = [];
    try {
      const parsed =
        typeof enrollment.completedModuleIds === "string"
          ? JSON.parse(enrollment.completedModuleIds)
          : enrollment.completedModuleIds;
      if (Array.isArray(parsed)) {
        completedIds = parsed
          .map((id) => String(id))
          .filter((id) => validModuleIds.has(id));
      }
    } catch {
      completedIds = [];
    }

    if (completedIds.includes(toggleModuleId)) {
      completedIds = completedIds.filter((id) => id !== toggleModuleId);
    } else {
      completedIds.push(toggleModuleId);
    }

    const total = modules.length || 1;
    const progressPct = Math.round((completedIds.length / total) * 100);
    const status =
      progressPct >= 100
        ? "COMPLETED"
        : progressPct > 0
        ? "IN_PROGRESS"
        : "ENROLLED";

    const updated = await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: {
        completedModuleIds: JSON.stringify(completedIds),
        progressPct,
        status,
        completedAt: status === "COMPLETED" ? new Date() : null,
      },
    });

    const certResult = await maybeIssueCourseCertificate(user.id, courseId);
    const competencyProfile = await computeTraineeCompetencyProfile(user.id);

    return NextResponse.json({
      enrollment: updated,
      completedModuleIds: completedIds,
      competencyProfile,
      certificate: certResult.certificate,
      certificateIssued: certResult.issued,
    });
  } catch (err) {
    console.error("Enrollment PATCH error:", err);
    return NextResponse.json(
      { error: "Failed to update module progress. Please try again." },
      { status: 500 }
    );
  }
}
