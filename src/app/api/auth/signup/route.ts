import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const password = String(body.password || "");
    const name = String(body.name || "").trim();
    const department = String(body.department || "").trim();
    const cadre = String(body.cadre || "").trim();
    const requestedRole = String(body.role || "TRAINEE").toUpperCase();

    if (!email || !password || !name || !department || !cadre) {
      return NextResponse.json(
        { error: "Name, email, password, department, and cadre are required." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    // Public signup only allows TRAINEE or TRAINER; both start in PENDING status until Admin approval
    const role: Role = requestedRole === "TRAINER" ? "TRAINER" : "TRAINEE";

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);

    const qualifications = String(
      body.qualifications || "B.Sc. / M.Sc. Atmospheric Sciences"
    ).trim();
    const experienceText = String(body.experience || "2 years").trim();
    const interestsOrTags = String(
      body.interestsOrTags || "Doppler Radar, Monsoon Forecasting"
    ).trim();
    const skills = String(
      body.skills || "Synoptic Charting, Weather Telemetry"
    ).trim();
    const bio = body.bio ? String(body.bio).trim() : null;

    const parsedExp = Number.parseInt(experienceText, 10);
    const experienceYears = Number.isNaN(parsedExp) ? 5 : Math.max(0, parsedExp);

    const user = await prisma.user.create({
      data: {
        email,
        name,
        nameHi: name,
        passwordHash,
        role,
        approvalStatus: "PENDING",
        department,
        departmentHi: department,
        cadre,
        cadreHi: cadre,
        employeeCode: `IMD-NEW-${Math.floor(1000 + Math.random() * 9000)}`,
        ...(role === "TRAINEE"
          ? {
              traineeProfile: {
                create: {
                  qualifications,
                  workExperience: experienceText,
                  interests: interestsOrTags,
                  skills,
                },
              },
            }
          : {
              trainerProfile: {
                create: {
                  qualifications,
                  experienceYears,
                  subjectExpertiseTags: interestsOrTags,
                  ...(bio ? { bio, bioHi: bio } : {}),
                },
              },
            }),
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        approvalStatus: true,
        department: true,
        cadre: true,
      },
    });

    const token = signSessionToken({ uid: user.id, role: user.role });
    const response = NextResponse.json(
      {
        user,
        redirectTo: "/pending-approval",
      },
      { status: 201 }
    );

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json(
      { error: "Failed to register account." },
      { status: 500 }
    );
  }
}
