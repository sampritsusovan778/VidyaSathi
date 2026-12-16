import { redirect } from "next/navigation";
import { getCurrentUser, getRoleDashboardPath } from "@/lib/auth";
import { computeTraineeCompetencyProfile } from "@/lib/competency";
import { prisma } from "@/lib/prisma";
import { TraineeDashboardClient } from "@/components/TraineeDashboardClient";

export const dynamic = "force-dynamic";

export default async function TraineePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");
  if (user.role !== "TRAINEE") redirect(getRoleDashboardPath(user.role));

  const [
    competencyProfile,
    courses,
    enrollments,
    assessments,
    submissions,
    libraryResources,
    certificatesCount,
  ] = await Promise.all([
    computeTraineeCompetencyProfile(user.id),
    prisma.course.findMany({
      where: { isPublished: true },
      include: {
        trainer: {
          select: {
            name: true,
            nameHi: true,
            trainerProfile: { select: { rating: true } },
          },
        },
        competency: { select: { title: true, titleHi: true, code: true } },
        _count: { select: { modules: true, feedbacks: true } },
      },
      orderBy: { code: "asc" },
    }),
    prisma.enrollment.findMany({
      where: { userId: user.id },
      orderBy: { enrolledAt: "desc" },
    }),
    prisma.assessment.findMany({
      include: {
        course: { select: { code: true, title: true, titleHi: true } },
        _count: { select: { questions: true } },
      },
      orderBy: [{ isBaseline: "desc" }, { deadline: "asc" }],
    }),
    prisma.submission.findMany({
      where: { userId: user.id },
      orderBy: { submittedAt: "desc" },
    }),
    prisma.trainerLibraryResource.findMany({
      include: {
        trainer: { select: { name: true, nameHi: true } },
        course: { select: { code: true, title: true, titleHi: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.certificate.findMany({
      where: { userId: user.id },
      include: {
        course: { select: { code: true, title: true, titleHi: true } },
      },
      orderBy: { issuedAt: "desc" },
    }),
  ]);

  let parsedCerts: string[] = [];
  if (user.traineeProfile?.certificates) {
    try {
      const p = JSON.parse(user.traineeProfile.certificates);
      if (Array.isArray(p)) parsedCerts = p.map(String);
    } catch {
      parsedCerts = [];
    }
  }

  const enrollmentByCourse = new Map(enrollments.map((e) => [e.courseId, e]));
  const latestSubByAssessment = new Map<string, (typeof submissions)[number]>();
  for (const s of submissions) {
    if (!latestSubByAssessment.has(s.assessmentId)) {
      latestSubByAssessment.set(s.assessmentId, s);
    }
  }

  const now = new Date();
  const baselineAssessment = assessments.find((a) => a.isBaseline) ?? null;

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
        profile: {
          qualifications: user.traineeProfile?.qualifications ?? "",
          workExperience: user.traineeProfile?.workExperience ?? "",
          interests: user.traineeProfile?.interests ?? "",
          skills: user.traineeProfile?.skills ?? "",
          certificates: parsedCerts,
          baselineCompleted: user.traineeProfile?.baselineCompleted ?? false,
        },
      }}
      competencyProfile={competencyProfile}
      baselineAssessmentId={baselineAssessment?.id ?? null}
      courses={courses.map((c) => {
        const enr = enrollmentByCourse.get(c.id);
        return {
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
          trainerRating: c.trainer.trainerProfile?.rating ?? 4.8,
          competencyTitle: c.competency?.title ?? null,
          competencyTitleHi: c.competency?.titleHi ?? null,
          moduleCount: c._count.modules,
          feedbackCount: c._count.feedbacks,
          enrollment: enr
            ? {
                id: enr.id,
                status: enr.status,
                progressPct: enr.progressPct,
              }
            : null,
        };
      })}
      assessments={assessments.map((a) => {
        const sub = latestSubByAssessment.get(a.id);
        return {
          id: a.id,
          title: a.title,
          titleHi: a.titleHi,
          subject: a.subject,
          subjectHi: a.subjectHi,
          isBaseline: a.isBaseline,
          durationMin: a.durationMin,
          passingScore: a.passingScore,
          deadline: a.deadline ? a.deadline.toISOString() : null,
          isExpired: Boolean(!a.isBaseline && a.deadline && now > a.deadline),
          questionCount: a._count.questions,
          courseCode: a.course?.code ?? null,
          lastScore: sub?.scorePct ?? null,
          lastPassed: sub?.passed ?? null,
        };
      })}
      libraryResources={libraryResources.map((r) => ({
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
        trainerName: r.trainer.name,
        trainerNameHi: r.trainer.nameHi,
        courseCode: r.course?.code ?? null,
      }))}
      certificatesCount={certificatesCount.length}
      earnedCertificates={certificatesCount.map((cert) => ({
        certificateCode: cert.certificateCode,
        scorePct: cert.scorePct,
        issuedAt: cert.issuedAt.toISOString(),
        courseCode: cert.course.code,
        courseTitle: cert.course.title,
        courseTitleHi: cert.course.titleHi,
      }))}
    />
  );
}
