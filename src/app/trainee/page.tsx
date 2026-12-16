import { redirect } from "next/navigation";
import { getCurrentUser, getRoleDashboardPath } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TraineeDashboardClient } from "@/components/TraineeDashboardClient";

export const dynamic = "force-dynamic";

export default async function TraineePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");
  if (user.role !== "TRAINEE") redirect(getRoleDashboardPath(user.role));

  const [enrollments, assessments, certificates] = await Promise.all([
    prisma.enrollment.findMany({
      where: { userId: user.id },
      include: {
        course: {
          include: {
            competency: { select: { title: true, titleHi: true, code: true } },
            _count: { select: { modules: true } },
          },
        },
      },
      orderBy: { enrolledAt: "desc" },
    }),
    prisma.assessment.findMany({
      include: {
        _count: { select: { questions: true } },
      },
      orderBy: [{ isBaseline: "desc" }, { deadline: "asc" }],
    }),
    prisma.certificate.findMany({
      where: { userId: user.id },
      include: { course: { select: { title: true, titleHi: true, code: true } } },
    }),
  ]);

  return (
    <TraineeDashboardClient
      user={{
        name: user.name,
        nameHi: user.nameHi,
        email: user.email,
        department: user.department,
        departmentHi: user.departmentHi,
        cadre: user.cadre,
        cadreHi: user.cadreHi,
        employeeCode: user.employeeCode,
        approvalStatus: user.approvalStatus,
        profile: user.traineeProfile
          ? {
              qualifications: user.traineeProfile.qualifications,
              workExperience: user.traineeProfile.workExperience,
              interests: user.traineeProfile.interests,
              skills: user.traineeProfile.skills,
              baselineCompleted: user.traineeProfile.baselineCompleted,
            }
          : null,
      }}
      enrollments={enrollments.map((e) => ({
        id: e.id,
        status: e.status,
        progressPct: e.progressPct,
        courseCode: e.course.code,
        courseTitle: e.course.title,
        courseTitleHi: e.course.titleHi,
        moduleCount: e.course._count.modules,
        competencyTitle: e.course.competency?.title ?? null,
        competencyTitleHi: e.course.competency?.titleHi ?? null,
      }))}
      assessments={assessments.map((a) => ({
        id: a.id,
        title: a.title,
        titleHi: a.titleHi,
        subject: a.subject,
        subjectHi: a.subjectHi,
        isBaseline: a.isBaseline,
        durationMin: a.durationMin,
        passingScore: a.passingScore,
        deadline: a.deadline ? a.deadline.toISOString() : null,
        questionCount: a._count.questions,
      }))}
      certificatesCount={certificates.length}
    />
  );
}
