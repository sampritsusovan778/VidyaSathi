import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { ApprovalStatus, Role } from "@prisma/client";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "vs_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET environment variable must be set in production."
    );
  }
  return "vidyasathi-moes-imd-capacity-connect-2026-dev-fallback";
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;

  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export interface SessionPayload {
  uid: string;
  role: Role;
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const fullPayload: SessionPayload = {
    uid: payload.uid,
    role: payload.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString(
    "base64url"
  );
  const signature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.uid || !parsed.role || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.uid },
    select: {
      id: true,
      email: true,
      name: true,
      nameHi: true,
      role: true,
      approvalStatus: true,
      department: true,
      departmentHi: true,
      cadre: true,
      cadreHi: true,
      employeeCode: true,
      createdAt: true,
      traineeProfile: true,
      trainerProfile: true,
    },
  });

  return user;
}

export function getRoleDashboardPath(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "/admin";
    case "TRAINER":
      return "/trainer";
    case "TRAINEE":
    default:
      return "/trainee";
  }
}

export function canAccessDashboard(status: ApprovalStatus): boolean {
  return status === "APPROVED";
}

export async function requireApprovedUser(allowedRoles?: Role[]) {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (user.approvalStatus !== "APPROVED") {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Account pending Admin approval" },
        { status: 403 }
      ),
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { user, errorResponse: null };
}

export const DEMO_ACCOUNTS = [
  {
    role: "TRAINEE" as const,
    labelEn: "Trainee (IMD Scientist-B)",
    labelHi: "प्रशिक्षु (आईएमडी वैज्ञानिक-बी)",
    email: "trainee@imd.gov.in",
    password: "Demo@IMD2026",
    hintEn: "Cyclone Warning Division • Pre-approved",
    hintHi: "चक्रवात चेतावनी प्रभाग • पूर्व-स्वीकृत",
  },
  {
    role: "TRAINER" as const,
    labelEn: "Trainer (Senior Faculty)",
    labelHi: "प्रशिक्षक (वरिष्ठ संकाय)",
    email: "trainer@imd.gov.in",
    password: "Demo@IMD2026",
    hintEn: "Radar & Observation Directorate • Pre-approved",
    hintHi: "रडार एवं प्रेक्षण निदेशालय • पूर्व-स्वीकृत",
  },
  {
    role: "ADMIN" as const,
    labelEn: "Admin (MoES Nodal Officer)",
    labelHi: "प्रशासक (मंत्रालय नोडल अधिकारी)",
    email: "admin@imd.gov.in",
    password: "Demo@IMD2026",
    hintEn: "MoES Capacity Building Cell • Pre-approved",
    hintHi: "पृथ्वी विज्ञान मंत्रालय प्रकोष्ठ • पूर्व-स्वीकृत",
  },
] as const;
