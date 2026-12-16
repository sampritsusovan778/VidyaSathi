import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { user, errorResponse } = await requireApprovedUser();
  if (errorResponse || !user) return errorResponse!;

  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject")?.trim();
  const query = searchParams.get("q")?.trim();

  const courses = await prisma.course.findMany({
    where: {
      isPublished: true,
      ...(subject && subject !== "ALL" ? { subject } : {}),
      ...(query
        ? {
            OR: [
              { title: { contains: query } },
              { titleHi: { contains: query } },
              { code: { contains: query } },
              { subject: { contains: query } },
            ],
          }
        : {}),
    },
    include: {
      trainer: {
        select: {
          id: true,
          name: true,
          nameHi: true,
          department: true,
          trainerProfile: {
            select: { rating: true, subjectExpertiseTags: true },
          },
        },
      },
      competency: {
        select: { id: true, code: true, title: true, titleHi: true },
      },
      enrollments: {
        where: { userId: user.id },
        select: {
          id: true,
          status: true,
          progressPct: true,
          completedModuleIds: true,
        },
      },
      _count: {
        select: { modules: true, feedbacks: true, assessments: true },
      },
    },
    orderBy: { code: "asc" },
  });

  return NextResponse.json({ courses });
}
