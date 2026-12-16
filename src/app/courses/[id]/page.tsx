import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CourseViewerClient } from "@/components/CourseViewerClient";

export const dynamic = "force-dynamic";

export default async function CourseViewerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");

  const { id } = await params;

  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      trainer: {
        select: {
          id: true,
          name: true,
          nameHi: true,
          department: true,
          trainerProfile: {
            select: { rating: true, qualifications: true, subjectExpertiseTags: true },
          },
        },
      },
      competency: true,
      modules: { orderBy: { orderIndex: "asc" } },
      libraryResources: { orderBy: { createdAt: "desc" } },
      assessments: {
        include: {
          _count: { select: { questions: true } },
          submissions: {
            where: { userId: user.id },
            orderBy: { submittedAt: "desc" },
            take: 1,
          },
        },
        orderBy: { deadline: "asc" },
      },
      feedbacks: {
        include: {
          user: { select: { name: true, nameHi: true, cadre: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!course) notFound();

  const enrollment =
    user.role === "TRAINEE"
      ? await prisma.enrollment.findUnique({
          where: { userId_courseId: { userId: user.id, courseId: course.id } },
        })
      : null;

  const existingCertificate =
    user.role === "TRAINEE"
      ? await prisma.certificate.findUnique({
          where: { userId_courseId: { userId: user.id, courseId: course.id } },
          select: { certificateCode: true, scorePct: true, issuedAt: true },
        })
      : null;

  let completedModuleIds: string[] = [];
  if (enrollment?.completedModuleIds) {
    try {
      const parsed = JSON.parse(enrollment.completedModuleIds);
      if (Array.isArray(parsed)) completedModuleIds = parsed;
    } catch {
      completedModuleIds = [];
    }
  }

  const now = new Date();

  return (
    <CourseViewerClient
      userRole={user.role}
      course={{
        id: course.id,
        code: course.code,
        title: course.title,
        titleHi: course.titleHi,
        description: course.description,
        descriptionHi: course.descriptionHi,
        subject: course.subject,
        subjectHi: course.subjectHi,
        level: course.level,
        durationHours: course.durationHours,
        trainerName: course.trainer.name,
        trainerNameHi: course.trainer.nameHi,
        trainerDepartment: course.trainer.department,
        trainerRating: course.trainer.trainerProfile?.rating ?? 4.8,
        competencyTitle: course.competency?.title ?? null,
        competencyTitleHi: course.competency?.titleHi ?? null,
        modules: course.modules.map((m) => ({
          id: m.id,
          orderIndex: m.orderIndex,
          title: m.title,
          titleHi: m.titleHi,
          contentType: m.contentType,
          contentUrl: m.contentUrl,
          body: m.body,
          bodyHi: m.bodyHi,
          durationMin: m.durationMin,
        })),
        libraryResources: course.libraryResources.map((r) => ({
          id: r.id,
          title: r.title,
          titleHi: r.titleHi,
          resourceType: r.resourceType,
          url: r.url,
          description: r.description,
          descriptionHi: r.descriptionHi,
          fileSizeLabel: r.fileSizeLabel,
        })),
        assessments: course.assessments.map((a) => ({
          id: a.id,
          title: a.title,
          titleHi: a.titleHi,
          passingScore: a.passingScore,
          durationMin: a.durationMin,
          deadline: a.deadline ? a.deadline.toISOString() : null,
          isExpired: Boolean(!a.isBaseline && a.deadline && now > a.deadline),
          questionCount: a._count.questions,
          lastScore: a.submissions[0]?.scorePct ?? null,
          lastPassed: a.submissions[0]?.passed ?? null,
        })),
        feedbacks: course.feedbacks.map((f) => ({
          id: f.id,
          rating: f.rating,
          comment: f.comment,
          authorName: f.user.name,
          authorNameHi: f.user.nameHi,
          authorCadre: f.user.cadre,
          createdAt: f.createdAt.toISOString(),
        })),
      }}
      initialEnrollment={
        enrollment
          ? {
              id: enrollment.id,
              status: enrollment.status,
              progressPct: enrollment.progressPct,
              completedModuleIds,
            }
          : null
      }
      initialCertificate={
        existingCertificate
          ? {
              certificateCode: existingCertificate.certificateCode,
              scorePct: existingCertificate.scorePct,
              issuedAt: existingCertificate.issuedAt.toISOString(),
            }
          : null
      }
    />
  );
}
