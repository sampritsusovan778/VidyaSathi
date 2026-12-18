import { redirect } from "next/navigation";
import { getCurrentUser, getRoleDashboardPath } from "@/lib/auth";
import { getAdminAnalytics } from "@/lib/analytics";
import { rankTrainersForTopic } from "@/lib/competency-mapping";
import { prisma } from "@/lib/prisma";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");
  if (user.role !== "ADMIN") redirect(getRoleDashboardPath(user.role));

  const [users, courses, notices, certificates, analytics, initialMapping] =
    await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          nameHi: true,
          role: true,
          approvalStatus: true,
          department: true,
          cadre: true,
          employeeCode: true,
          createdAt: true,
          traineeProfile: {
            select: {
              qualifications: true,
              workExperience: true,
              interests: true,
              skills: true,
            },
          },
          trainerProfile: {
            select: {
              qualifications: true,
              experienceYears: true,
              subjectExpertiseTags: true,
              bio: true,
              rating: true,
            },
          },
        },
        orderBy: [{ approvalStatus: "asc" }, { createdAt: "desc" }],
      }),
      prisma.course.findMany({
        include: {
          trainer: { select: { id: true, name: true, nameHi: true } },
        },
        orderBy: { code: "asc" },
      }),
      prisma.homepageNotice.findMany({
        orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
      }),
      prisma.certificate.findMany({
        include: {
          user: {
            select: {
              name: true,
              nameHi: true,
              department: true,
              employeeCode: true,
            },
          },
          course: {
            select: { code: true, title: true, titleHi: true },
          },
        },
        orderBy: { issuedAt: "desc" },
      }),
      getAdminAnalytics(),
      rankTrainersForTopic({ subject: "Doppler Radar Meteorology" }),
    ]);

  return (
    <AdminDashboardClient
      currentAdmin={{
        id: user.id,
        name: user.name,
        nameHi: user.nameHi,
        department: user.department,
        cadre: user.cadre,
      }}
      initialUsers={users.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
      }))}
      initialCourses={courses.map((c) => ({
        id: c.id,
        code: c.code,
        title: c.title,
        titleHi: c.titleHi,
        subject: c.subject,
        trainerId: c.trainerId,
        trainerName: c.trainer.name,
      }))}
      initialNotices={notices.map((n) => ({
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
      initialCertificates={certificates.map((cert) => ({
        id: cert.id,
        certificateCode: cert.certificateCode,
        scorePct: cert.scorePct,
        issuedAt: cert.issuedAt.toISOString(),
        userName: cert.user.name,
        userNameHi: cert.user.nameHi,
        department: cert.user.department,
        employeeCode: cert.user.employeeCode,
        courseCode: cert.course.code,
        courseTitle: cert.course.title,
        courseTitleHi: cert.course.titleHi,
      }))}
      initialAnalytics={analytics}
      initialMatches={initialMapping.matches}
    />
  );
}
