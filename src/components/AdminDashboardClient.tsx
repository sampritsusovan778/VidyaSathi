"use client";

import React, { useState } from "react";
import {
  Award,
  BookOpen,
  Check,
  Clock,
  Layers,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";

interface ManagedUser {
  id: string;
  email: string;
  name: string;
  nameHi: string | null;
  role: "TRAINEE" | "TRAINER" | "ADMIN";
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  department: string;
  cadre: string;
  employeeCode: string | null;
  createdAt: string;
}

export function AdminDashboardClient({
  currentAdmin,
  initialUsers,
  counts,
}: {
  currentAdmin: {
    id: string;
    name: string;
    nameHi: string | null;
    department: string;
    cadre: string;
  };
  initialUsers: ManagedUser[];
  counts: {
    courses: number;
    competencies: number;
    certificates: number;
  };
}) {
  const { locale } = useLanguage();
  const [users, setUsers] = useState<ManagedUser[]>(initialUsers);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("ALL");

  const updateApproval = async (
    userId: string,
    nextStatus: "APPROVED" | "REJECTED" | "PENDING"
  ) => {
    setUpdatingId(userId);
    try {
      const res = await fetch("/api/admin/approvals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, approvalStatus: nextStatus }),
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === userId ? { ...u, approvalStatus: nextStatus } : u
          )
        );
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const pendingCount = users.filter((u) => u.approvalStatus === "PENDING").length;
  const visibleUsers =
    filter === "ALL"
      ? users
      : users.filter((u) => u.approvalStatus === filter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Nodal Officer Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0c2d57] text-xs font-bold mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#ea580c]" />
            <span>
              {locale === "hi"
                ? "MoES / IMD नोडल प्रशासक"
                : "MoES / IMD NODAL ADMIN"}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0c2d57]">
            {locale === "hi" && currentAdmin.nameHi
              ? currentAdmin.nameHi
              : currentAdmin.name}
          </h1>
          <p className="text-sm text-slate-600">
            {currentAdmin.cadre} • {currentAdmin.department}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-center">
            <Clock className="w-4 h-4 text-amber-700 mx-auto mb-1" />
            <div className="text-lg font-bold text-amber-900">{pendingCount}</div>
            <div className="text-[11px] text-amber-800">
              {locale === "hi" ? "लंबित अनुमोदन" : "Pending"}
            </div>
          </div>
          <div className="rounded-xl bg-blue-50 px-4 py-2.5 text-center">
            <BookOpen className="w-4 h-4 text-[#0c2d57] mx-auto mb-1" />
            <div className="text-lg font-bold text-[#0c2d57]">
              {counts.courses}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "पाठ्यक्रम" : "Courses"}
            </div>
          </div>
          <div className="rounded-xl bg-purple-50 px-4 py-2.5 text-center">
            <Layers className="w-4 h-4 text-purple-700 mx-auto mb-1" />
            <div className="text-lg font-bold text-purple-900">
              {counts.competencies}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "दक्षताएं" : "Competencies"}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-center">
            <Award className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
            <div className="text-lg font-bold text-emerald-900">
              {counts.certificates}
            </div>
            <div className="text-[11px] text-slate-600">
              {locale === "hi" ? "प्रमाणपत्र" : "Certificates"}
            </div>
          </div>
        </div>
      </div>

      {/* User Approval Governance Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[#0c2d57]">
            <Users className="w-5 h-5 text-[#ea580c]" />
            <div>
              <h2 className="font-bold text-base">
                {locale === "hi"
                  ? "प्रशिक्षु एवं प्रशिक्षक अनुमोदन कतार"
                  : "Trainee & Trainer Approval Governance"}
              </h2>
              <p className="text-xs text-slate-500">
                {locale === "hi"
                  ? "केवल स्वीकृत (APPROVED) उपयोगकर्ता ही डैशबोर्ड खोल सकते हैं।"
                  : "Only APPROVED users can access protected role dashboards."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "PENDING", "APPROVED", "REJECTED"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  filter === tab
                    ? "bg-[#0c2d57] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3 px-4">Official / Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Division &amp; Cadre</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">
                      {locale === "hi" && u.nameHi ? u.nameHi : u.name}
                    </div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-xs font-semibold">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    <div>{u.department}</div>
                    <div className="text-slate-400">{u.cadre}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        u.approvalStatus === "APPROVED"
                          ? "bg-emerald-50 text-emerald-700"
                          : u.approvalStatus === "PENDING"
                          ? "bg-amber-50 text-amber-800"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {u.approvalStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {u.id === currentAdmin.id ? (
                      <span className="text-xs text-slate-400">
                        Current Admin
                      </span>
                    ) : (
                      <div className="inline-flex items-center gap-1.5">
                        {u.approvalStatus !== "APPROVED" && (
                          <button
                            type="button"
                            disabled={updatingId === u.id}
                            onClick={() => updateApproval(u.id, "APPROVED")}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                        )}
                        {u.approvalStatus !== "REJECTED" && (
                          <button
                            type="button"
                            disabled={updatingId === u.id}
                            onClick={() => updateApproval(u.id, "REJECTED")}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
