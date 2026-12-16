import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [notices, courses, competenciesCount, trainersCount, resourcesCount] =
    await Promise.all([
      prisma.homepageNotice.findMany({
        orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
      }),
      prisma.course.findMany({
        where: { isPublished: true },
        include: {
          trainer: { select: { name: true, nameHi: true, department: true } },
          competency: { select: { code: true, title: true, titleHi: true } },
          _count: { select: { modules: true, enrollments: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.competency.count(),
      prisma.user.count({ where: { role: "TRAINER", approvalStatus: "APPROVED" } }),
      prisma.trainerLibraryResource.count(),
    ]);

  return NextResponse.json({
    notices,
    courses,
    stats: {
      courses: courses.length,
      competencies: competenciesCount,
      trainers: trainersCount,
      resources: resourcesCount,
    },
  });
}
