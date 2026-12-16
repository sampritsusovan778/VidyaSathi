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

  const [courses, resources] = await Promise.all([
    prisma.course.findMany({
      where: { trainerId: user.id },
      include: {
        competency: { select: { title: true, titleHi: true } },
        _count: { select: { modules: true, enrollments: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.trainerLibraryResource.findMany({
      where: { trainerId: user.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <TrainerDashboardClient
      user={{
        name: user.name,
        nameHi: user.nameHi,
        email: user.email,
        department: user.department,
        departmentHi: user.departmentHi,
        cadre: user.cadre,
        cadreHi: user.cadreHi,
        employeeCode: user.employeeCode,
        profile: user.trainerProfile
          ? {
              qualifications: user.trainerProfile.qualifications,
              experienceYears: user.trainerProfile.experienceYears,
              subjectExpertiseTags: user.trainerProfile.subjectExpertiseTags,
              rating: user.trainerProfile.rating,
              bio: user.trainerProfile.bio,
              bioHi: user.trainerProfile.bioHi,
            }
          : null,
      }}
      courses={courses.map((c) => ({
        id: c.id,
        code: c.code,
        title: c.title,
        titleHi: c.titleHi,
        level: c.level,
        durationHours: c.durationHours,
        moduleCount: c._count.modules,
        enrollmentCount: c._count.enrollments,
      }))}
      resources={resources.map((r) => ({
        id: r.id,
        title: r.title,
        titleHi: r.titleHi,
        resourceType: r.resourceType,
        subject: r.subject,
        subjectHi: r.subjectHi,
        fileSizeLabel: r.fileSizeLabel,
      }))}
    />
  );
}
