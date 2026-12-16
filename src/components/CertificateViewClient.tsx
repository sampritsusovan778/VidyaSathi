"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import {
  ArrowLeft,
  Award,
  Download,
  ExternalLink,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export interface CertificateData {
  certificateCode: string;
  scorePct: number;
  issuedAt: string;
  userName: string;
  userNameHi: string | null;
  department: string;
  departmentHi: string | null;
  cadre: string;
  cadreHi: string | null;
  employeeCode: string | null;
  courseCode: string;
  courseTitle: string;
  courseTitleHi: string;
  courseSubject: string;
  durationHours: number;
  trainerName: string;
}

export function CertificateViewClient({
  certificate,
  backHref,
}: {
  certificate: CertificateData;
  backHref: string;
}) {
  const { locale } = useLanguage();
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const verifyUrl = `${window.location.origin}/verify/${certificate.certificateCode}`;
    QRCode.toDataURL(verifyUrl, {
      width: 240,
      margin: 1,
      color: { dark: "#0c2d57", light: "#ffffff" },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [certificate.certificateCode]);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const verifyUrl = `${window.location.origin}/verify/${certificate.certificateCode}`;
      const qr =
        qrDataUrl ||
        (await QRCode.toDataURL(verifyUrl, {
          width: 240,
          margin: 1,
          color: { dark: "#0c2d57", light: "#ffffff" },
        }));

      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });

      const w = doc.internal.pageSize.getWidth();
      const h = doc.internal.pageSize.getHeight();

      // Border frame
      doc.setDrawColor(12, 45, 87);
      doc.setLineWidth(1.5);
      doc.rect(10, 10, w - 20, h - 20);
      doc.setDrawColor(234, 88, 12);
      doc.setLineWidth(0.5);
      doc.rect(13, 13, w - 26, h - 26);

      // Tricolor top accent
      doc.setFillColor(255, 153, 51);
      doc.rect(13, 13, (w - 26) / 3, 2.5, "F");
      doc.setFillColor(255, 255, 255);
      doc.rect(13 + (w - 26) / 3, 13, (w - 26) / 3, 2.5, "F");
      doc.setFillColor(19, 136, 8);
      doc.rect(13 + ((w - 26) * 2) / 3, 13, (w - 26) / 3, 2.5, "F");

      // Header
      doc.setTextColor(12, 45, 87);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text(
        "GOVERNMENT OF INDIA • MINISTRY OF EARTH SCIENCES (MoES)",
        w / 2,
        28,
        { align: "center" }
      );
      doc.setFontSize(11);
      doc.text(
        "INDIA METEOROLOGICAL DEPARTMENT (IMD) • VIDYASATHI CAPACITY CONNECT",
        w / 2,
        35,
        { align: "center" }
      );

      // Certificate Title
      doc.setTextColor(234, 88, 12);
      doc.setFontSize(26);
      doc.text("CERTIFICATE OF COMPETENCY", w / 2, 54, { align: "center" });

      doc.setTextColor(71, 85, 105);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      doc.text("This is to certify that", w / 2, 68, { align: "center" });

      // Recipient Name
      doc.setTextColor(12, 45, 87);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.text(certificate.userName, w / 2, 82, { align: "center" });

      doc.setTextColor(71, 85, 105);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text(
        `${certificate.cadre} • ${certificate.department}${
          certificate.employeeCode ? ` (${certificate.employeeCode})` : ""
        }`,
        w / 2,
        91,
        { align: "center" }
      );

      doc.setFontSize(12);
      doc.text(
        "has successfully completed all training modules and passed the qualifying assessment for",
        w / 2,
        106,
        { align: "center" }
      );

      // Course Title
      doc.setTextColor(12, 45, 87);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text(
        `${certificate.courseCode}: ${certificate.courseTitle}`,
        w / 2,
        118,
        { align: "center", maxWidth: w - 60 }
      );

      doc.setTextColor(21, 128, 61);
      doc.setFontSize(12);
      doc.text(
        `Assessment Score: ${certificate.scorePct}%   •   Duration: ${certificate.durationHours} Hours`,
        w / 2,
        132,
        { align: "center" }
      );

      // Footer Signature & QR
      const issuedDate = new Date(certificate.issuedAt).toLocaleDateString(
        "en-IN",
        { day: "2-digit", month: "short", year: "numeric" }
      );

      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text(certificate.trainerName, 30, 166);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text("Course Faculty, IMD Training Directorate", 30, 172);

      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(`Certificate ID: ${certificate.certificateCode}`, w / 2, 162, {
        align: "center",
      });
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`Issued on: ${issuedDate}`, w / 2, 168, { align: "center" });
      doc.text(`Verify: /verify/${certificate.certificateCode}`, w / 2, 174, {
        align: "center",
      });

      if (qr) {
        doc.addImage(qr, "PNG", w - 58, 142, 34, 34);
        doc.setFontSize(8);
        doc.text("Scan QR to Verify", w - 41, 180, { align: "center" });
      }

      doc.save(`${certificate.certificateCode}.pdf`);
    } finally {
      setDownloading(false);
    }
  };

  const issuedDateFormatted = new Date(certificate.issuedAt).toLocaleDateString(
    locale === "hi" ? "hi-IN" : "en-IN",
    { day: "2-digit", month: "long", year: "numeric" }
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Action Bar (hidden when printing) */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0c2d57] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>
            {locale === "hi" ? "कार्यक्षेत्र पर वापस जाएं" : "Back to Workspace"}
          </span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/verify/${certificate.certificateCode}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>
              {locale === "hi" ? "सत्यापन पृष्ठ खोलें" : "Public Verify Page"}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{locale === "hi" ? "प्रिंट करें" : "Print"}</span>
          </button>

          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-semibold shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {downloading
                ? "Generating PDF..."
                : locale === "hi"
                ? "PDF प्रमाणपत्र डाउनलोड करें"
                : "Download PDF Certificate"}
            </span>
          </button>
        </div>
      </div>

      {/* Printable Certificate Frame */}
      <div className="bg-white rounded-2xl border-4 border-[#0c2d57] shadow-xl overflow-hidden">
        <div className="tricolor-strip" />
        <div className="p-8 sm:p-12 border-4 border-amber-500/30 m-3 rounded-xl text-center space-y-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-[#0c2d57] text-xs font-bold">
              <ShieldCheck className="w-4 h-4 text-[#15803d]" />
              <span>
                {locale === "hi"
                  ? "भारत सरकार • पृथ्वी विज्ञान मंत्रालय • भारत मौसम विज्ञान विभाग"
                  : "GOVERNMENT OF INDIA • MINISTRY OF EARTH SCIENCES • IMD"}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#0c2d57] tracking-tight pt-3">
              {locale === "hi"
                ? "दक्षता एवं प्रशिक्षण प्रमाणपत्र"
                : "CERTIFICATE OF COMPETENCY"}
            </h1>
            <p className="text-xs uppercase tracking-widest text-[#ea580c] font-bold">
              VidyaSathi — Capacity Connect (SIH PS 26075)
            </p>
          </div>

          <div className="space-y-2 py-2">
            <p className="text-sm text-slate-600">
              {locale === "hi"
                ? "यह प्रमाणित किया जाता है कि"
                : "This is to certify that"}
            </p>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {locale === "hi" && certificate.userNameHi
                ? certificate.userNameHi
                : certificate.userName}
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              {locale === "hi" && certificate.cadreHi
                ? certificate.cadreHi
                : certificate.cadre}{" "}
              •{" "}
              {locale === "hi" && certificate.departmentHi
                ? certificate.departmentHi
                : certificate.department}
              {certificate.employeeCode ? ` (${certificate.employeeCode})` : ""}
            </p>
          </div>

          <div className="max-w-2xl mx-auto space-y-2">
            <p className="text-sm text-slate-600">
              {locale === "hi"
                ? "ने सफलतापूर्वक सभी प्रशिक्षण मॉड्यूल पूरे किए और मूल्यांकन परीक्षा उत्तीर्ण की:"
                : "has successfully completed all structured modules and passed the qualifying assessment for:"}
            </p>
            <div className="rounded-xl bg-blue-50/70 border border-blue-200 px-5 py-3">
              <div className="text-xs font-bold text-[#ea580c]">
                {certificate.courseCode} • {certificate.courseSubject}
              </div>
              <div className="text-lg sm:text-xl font-bold text-[#0c2d57] mt-0.5">
                {locale === "hi"
                  ? certificate.courseTitleHi
                  : certificate.courseTitle}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-emerald-700 pt-1">
              <span className="inline-flex items-center gap-1">
                <Award className="w-4 h-4" />
                {locale === "hi" ? "अंक:" : "Assessment Score:"}{" "}
                {certificate.scorePct}%
              </span>
              <span>•</span>
              <span>
                {certificate.durationHours}{" "}
                {locale === "hi" ? "प्रशिक्षण घंटे" : "Hours"}
              </span>
            </div>
          </div>

          {/* Bottom Seal, Signature & Scannable QR */}
          <div className="pt-6 border-t border-slate-200 grid sm:grid-cols-3 gap-6 items-center text-left">
            <div>
              <div className="font-bold text-sm text-slate-900">
                {certificate.trainerName}
              </div>
              <div className="text-xs text-slate-500">
                {locale === "hi"
                  ? "पाठ्यक्रम संकाय, आईएमडी प्रशिक्षण निदेशालय"
                  : "Lead Faculty, IMD Training Directorate"}
              </div>
            </div>

            <div className="sm:text-center space-y-1">
              <div className="text-xs font-bold text-[#0c2d57] font-mono">
                {certificate.certificateCode}
              </div>
              <div className="text-xs text-slate-500">
                {locale === "hi" ? "जारी तिथि:" : "Issued:"}{" "}
                {issuedDateFormatted}
              </div>
            </div>

            <div className="flex sm:justify-end items-center gap-3">
              {qrDataUrl ? (
                <div className="text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrDataUrl}
                    alt={`QR verification code for ${certificate.certificateCode}`}
                    className="w-24 h-24 rounded-lg border border-slate-200 p-1 bg-white"
                  />
                  <div className="text-[10px] font-semibold text-slate-500 mt-1">
                    {locale === "hi" ? "सत्यापन हेतु स्कैन करें" : "Scan to Verify"}
                  </div>
                </div>
              ) : (
                <div className="w-24 h-24 rounded-lg bg-slate-100 animate-pulse" />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
