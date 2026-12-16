import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { getAdminAnalytics } from "@/lib/analytics";

export async function GET() {
  const { errorResponse } = await requireApprovedUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const analytics = await getAdminAnalytics();
  return NextResponse.json(analytics);
}
