import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { HomepageClient } from "@/components/HomepageClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [user, notices, courses, competenciesCount, trainersCount, resourcesCount] =
    await Promise.all([
      getCurrentUser(),
      prisma.homepageNotice.findMany({
        orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
      }),
      prisma.course.findMany({
        where: { isPublished: true },
        include: {
          trainer: { select: { name: true, nameHi: true } },
          competency: { select: { title: true, titleHi: true } },
          _count: { select: { modules: true } },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.competency.count(),
      prisma.user.count({ where: { role: "TRAINER", approvalStatus: "APPROVED" } }),
      prisma.trainerLibraryResource.count(),
    ]);

  return (
    <HomepageClient
      user={
        user
          ? {
              id: user.id,
              name: user.name,
              nameHi: user.nameHi,
              email: user.email,
              role: user.role,
              approvalStatus: user.approvalStatus,
              department: user.department,
              cadre: user.cadre,
            }
          : null
      }
      notices={notices.map((n) => ({
        id: n.id,
        category: n.category,
        title: n.title,
        titleHi: n.titleHi,
        summary: n.summary,
        summaryHi: n.summaryHi,
        badge: n.badge,
        badgeHi: n.badgeHi,
        linkUrl: n.linkUrl,
        isPinned: n.isPinned,
        publishedAt: n.publishedAt.toISOString(),
      }))}
      courses={courses.map((c) => ({
        id: c.id,
        code: c.code,
        title: c.title,
        titleHi: c.titleHi,
        description: c.description,
        descriptionHi: c.descriptionHi,
        subject: c.subject,
        subjectHi: c.subjectHi,
        level: c.level,
        durationHours: c.durationHours,
        trainerName: c.trainer.name,
        trainerNameHi: c.trainer.nameHi,
        competencyTitle: c.competency?.title ?? null,
        competencyTitleHi: c.competency?.titleHi ?? null,
        moduleCount: c._count.modules,
      }))}
      stats={{
        courses: courses.length,
        competencies: competenciesCount,
        trainers: trainersCount,
        resources: resourcesCount,
      }}
    />
  );
}
