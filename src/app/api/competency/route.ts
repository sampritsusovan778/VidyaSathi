import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/auth";
import { computeTraineeCompetencyProfile } from "@/lib/competency";

export async function GET() {
  const { user, errorResponse } = await requireApprovedUser(["TRAINEE"]);
  if (errorResponse || !user) return errorResponse!;

  const profile = await computeTraineeCompetencyProfile(user.id);
  return NextResponse.json(profile);
}
