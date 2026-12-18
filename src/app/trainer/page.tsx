import { redirect } from "next/navigation";
import { getCurrentUser, getRoleDashboardPath } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TrainerDashboardClient } from "@/components/TrainerDashboardClient";

export const dynamic = "force-dynamic";

export default async function TrainerPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");
  if (user.role !== "TRAINER") redirect(getRoleDashboardPath(user.role));

  const [
    allCourses,
    competencies,
    resources,
    assessments,
    feedbacks,
  ] = await Promise.all([
    prisma.course.findMany({
      include: {
        competency: { select: { id: true, title: true, titleHi: true } },
        enrollments: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                nameHi: true,
                email: true,
                department: true,
              },
            },
          },
          orderBy: { enrolledAt: "desc" },
        },
        _count: { select: { modules: true, enrollments: true, certificates: true } },
      },
      orderBy: { code: "asc" },
    }),
    prisma.competency.findMany({ orderBy: { code: "asc" } }),
    prisma.trainerLibraryResource.findMany({
      include: {
        trainer: { select: { id: true, name: true, nameHi: true } },
        course: { select: { id: true, code: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.assessment.findMany({
      include: {
        course: { select: { id: true, code: true, title: true } },
        submissions: {
          select: {
            userId: true,
            proctoringStatus: true,
            autoSubmitted: true,
            violationCount: true,
          },
        },
        _count: { select: { questions: true, submissions: true } },
      },
      orderBy: [{ isBaseline: "desc" }, { createdAt: "desc" }],
    }),
    prisma.feedback.findMany({
      where: { trainerId: user.id },
      include: {
        user: { select: { name: true, nameHi: true, cadre: true } },
        course: { select: { code: true, title: true, titleHi: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const now = new Date();

  return (
    <TrainerDashboardClient
      user={{
        id: user.id,
        name: user.name,
        nameHi: user.nameHi,
        email: user.email,
        department: user.department,
        departmentHi: user.departmentHi,
        cadre: user.cadre,
        cadreHi: user.cadreHi,
        employeeCode: user.employeeCode,
        profile: {
          qualifications: user.trainerProfile?.qualifications ?? "",
          experienceYears: user.trainerProfile?.experienceYears ?? 5,
          subjectExpertiseTags:
            user.trainerProfile?.subjectExpertiseTags ?? "",
          rating: user.trainerProfile?.rating ?? 4.8,
          bio: user.trainerProfile?.bio ?? "",
          bioHi: user.trainerProfile?.bioHi ?? "",
        },
      }}
      courses={allCourses.map((c) => ({
        id: c.id,
        code: c.code,
        title: c.title,
        titleHi: c.titleHi,
        description: c.description,
        descriptionHi: c.descriptionHi,
        subject: c.subject,
        level: c.level,
        durationHours: c.durationHours,
        isPublished: c.isPublished,
        isOwn: c.trainerId === user.id,
        moduleCount: c._count.modules,
        enrollmentCount: c._count.enrollments,
        certificatesCount: c._count.certificates,
        enrollments: c.enrollments.map((enr) => ({
          userId: enr.user.id,
          name: enr.user.name,
          nameHi: enr.user.nameHi,
          email: enr.user.email,
          department: enr.user.department,
          status: enr.status,
          progressPct: enr.progressPct,
          completedAt: enr.completedAt ? enr.completedAt.toISOString() : null,
        })),
      }))}
      competencies={competencies.map((comp) => ({
        id: comp.id,
        code: comp.code,
        title: comp.title,
        titleHi: comp.titleHi,
      }))}
      initialResources={resources.map((r) => ({
        id: r.id,
        title: r.title,
        titleHi: r.titleHi,
        resourceType: r.resourceType,
        subject: r.subject,
        subjectHi: r.subjectHi,
        url: r.url,
        description: r.description,
        descriptionHi: r.descriptionHi,
        fileSizeLabel: r.fileSizeLabel,
        trainerId: r.trainerId,
        trainerName: r.trainer.name,
        trainerNameHi: r.trainer.nameHi,
        courseId: r.courseId,
        courseCode: r.course?.code ?? null,
      }))}
      initialAssessments={assessments.map((a) => {
        const subsByUser = new Map<string, typeof a.submissions>();
        for (const s of a.submissions) {
          const list = subsByUser.get(s.userId) ?? [];
          list.push(s);
          subsByUser.set(s.userId, list);
        }
        let flaggedCount = 0;
        let autoSubmittedCount = 0;
        for (const userSubs of subsByUser.values()) {
          const hasAuto = userSubs.some(
            (s) => s.autoSubmitted || s.proctoringStatus === "AUTO_SUBMITTED"
          );
          const hasFlag =
            !hasAuto &&
            userSubs.some(
              (s) => s.violationCount > 0 || s.proctoringStatus === "FLAGGED"
            );
          if (hasAuto) autoSubmittedCount += 1;
          else if (hasFlag) flaggedCount += 1;
        }
        return {
          id: a.id,
          title: a.title,
          titleHi: a.titleHi,
          subject: a.subject,
          subjectHi: a.subjectHi,
          isBaseline: a.isBaseline,
          passingScore: a.passingScore,
          durationMin: a.durationMin,
          enableProctoring: a.enableProctoring,
          requireWebcam: a.requireWebcam,
          maxAttempts: a.maxAttempts,
          deadline: a.deadline ? a.deadline.toISOString() : null,
          isExpired: Boolean(!a.isBaseline && a.deadline && now > a.deadline),
          questionCount: a._count.questions,
          submissionCount: a._count.submissions,
          flaggedCount,
          autoSubmittedCount,
          courseCode: a.course?.code ?? null,
        };
      })}
      feedbacks={feedbacks.map((f) => ({
        id: f.id,
        rating: f.rating,
        comment: f.comment,
        authorName: f.user.name,
        authorNameHi: f.user.nameHi,
        authorCadre: f.user.cadre,
        courseCode: f.course.code,
        courseTitle: f.course.title,
        courseTitleHi: f.course.titleHi,
        createdAt: f.createdAt.toISOString(),
      }))}
    />
  );
}
