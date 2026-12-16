import { redirect } from "next/navigation";
import { getCurrentUser, getRoleDashboardPath } from "@/lib/auth";
import { PendingApprovalClient } from "@/components/PendingApprovalClient";

export const dynamic = "force-dynamic";

export default async function PendingApprovalPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  if (user.approvalStatus === "APPROVED") {
    redirect(getRoleDashboardPath(user.role));
  }

  return (
    <PendingApprovalClient
      user={{
        name: user.name,
        nameHi: user.nameHi,
        email: user.email,
        role: user.role,
        approvalStatus: user.approvalStatus,
        department: user.department,
        cadre: user.cadre,
      }}
    />
  );
}
