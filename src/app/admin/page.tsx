import { redirect } from "next/navigation";
import { getCurrentUser, getRoleDashboardPath } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.approvalStatus !== "APPROVED") redirect("/pending-approval");
  if (user.role !== "ADMIN") redirect(getRoleDashboardPath(user.role));

  const [users, coursesCount, competenciesCount, certificatesCount] =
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
        },
        orderBy: [{ approvalStatus: "asc" }, { createdAt: "desc" }],
      }),
      prisma.course.count(),
      prisma.competency.count(),
      prisma.certificate.count(),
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
      counts={{
        courses: coursesCount,
        competencies: competenciesCount,
        certificates: certificatesCount,
      }}
    />
  );
}
