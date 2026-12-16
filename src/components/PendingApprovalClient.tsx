"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Clock, LogOut, RefreshCw, ShieldX } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export function PendingApprovalClient({
  user,
}: {
  user: {
    name: string;
    nameHi: string | null;
    email: string;
    role: string;
    approvalStatus: "PENDING" | "REJECTED";
    department: string;
    cadre: string;
  };
}) {
  const { locale, t } = useLanguage();
  const router = useRouter();

  const isRejected = user.approvalStatus === "REJECTED";

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
        <div
          className={`w-14 h-14 mx-auto rounded-full flex items-center justify-center mb-4 ${
            isRejected
              ? "bg-red-100 text-red-700"
              : "bg-amber-100 text-amber-700"
          }`}
        >
          {isRejected ? (
            <ShieldX className="w-7 h-7" />
          ) : (
            <Clock className="w-7 h-7" />
          )}
        </div>

        <span
          className={`inline-block px-3 py-1 rounded-full text-xs font-bold mb-3 ${
            isRejected
              ? "bg-red-50 text-red-700 border border-red-200"
              : "bg-amber-50 text-amber-800 border border-amber-200"
          }`}
        >
          {isRejected ? t.statusRejected : t.statusPending}
        </span>

        <h1 className="text-2xl font-bold text-[#0c2d57]">
          {isRejected ? t.approvalRejectedTitle : t.approvalPendingTitle}
        </h1>
        <p className="text-sm text-slate-600 mt-2 max-w-lg mx-auto leading-relaxed">
          {isRejected ? t.approvalRejectedDesc : t.approvalPendingDesc}
        </p>

        <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200 p-4 text-left text-xs space-y-1.5">
          <div>
            <span className="font-semibold text-slate-500">Name:</span>{" "}
            <span className="text-slate-900 font-medium">
              {locale === "hi" && user.nameHi ? user.nameHi : user.name}
            </span>
          </div>
          <div>
            <span className="font-semibold text-slate-500">Email:</span>{" "}
            <span className="text-slate-900">{user.email}</span>
          </div>
          <div>
            <span className="font-semibold text-slate-500">Role:</span>{" "}
            <span className="text-slate-900">{user.role}</span>
          </div>
          <div>
            <span className="font-semibold text-slate-500">Division / Cadre:</span>{" "}
            <span className="text-slate-900">
              {user.department} — {user.cadre}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => router.refresh()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0c2d57] text-white text-sm font-semibold hover:bg-[#133e75] transition cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{locale === "hi" ? "स्थिति जांचें" : "Check Approval Status"}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.navLogout}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
