import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getRoleDashboardPath,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const password = String(body.password || "");
    const expectedRoleRaw = body.expectedRole
      ? String(body.expectedRole).trim().toUpperCase()
      : "";
    const expectedRole =
      expectedRoleRaw === "TRAINEE" ||
      expectedRoleRaw === "TRAINER" ||
      expectedRoleRaw === "ADMIN"
        ? expectedRoleRaw
        : null;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        nameHi: true,
        passwordHash: true,
        role: true,
        approvalStatus: true,
        department: true,
        cadre: true,
      },
    });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (expectedRole && user.role !== expectedRole) {
      return NextResponse.json(
        {
          error: `This account belongs to the ${user.role} portal. Please sign in at /login/${user.role.toLowerCase()}.`,
        },
        { status: 403 }
      );
    }

    const token = signSessionToken({ uid: user.id, role: user.role });
    const redirectTo =
      user.approvalStatus === "APPROVED"
        ? getRoleDashboardPath(user.role)
        : "/pending-approval";

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        nameHi: user.nameHi,
        role: user.role,
        approvalStatus: user.approvalStatus,
        department: user.department,
        cadre: user.cadre,
      },
      redirectTo,
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Authentication failed." },
      { status: 500 }
    );
  }
}
