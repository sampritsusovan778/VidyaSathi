"use client";

import React, { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, Video, X } from "lucide-react";
import { formatEnumLabel } from "@/lib/format";

export interface ViewerResourceItem {
  title: string;
  titleHi?: string;
  resourceType: string;
  url: string;
  description?: string;
  descriptionHi?: string;
  subject?: string;
  fileSizeLabel?: string | null;
}

export function getVideoEmbedInfo(rawUrl: string): {
  kind: "HTML5" | "IFRAME";
  src: string;
} {
  const url = rawUrl.trim();
  const cleanPath = url.split("?")[0].toLowerCase();
  if (
    cleanPath.endsWith(".mp4") ||
    cleanPath.endsWith(".webm") ||
    cleanPath.endsWith(".ogv") ||
    cleanPath.endsWith(".mov")
  ) {
    return { kind: "HTML5", src: url };
  }

  try {
    const parsed = new URL(url, "https://vidyasathi.local");
    const host = parsed.hostname.toLowerCase();
    if (host.includes("youtube.com")) {
      if (parsed.pathname.startsWith("/embed/")) {
        return { kind: "IFRAME", src: url };
      }
      if (parsed.pathname.startsWith("/shorts/")) {
        const id = parsed.pathname.split("/")[2];
        if (id) {
          return {
            kind: "IFRAME",
            src: `https://www.youtube.com/embed/${id}?rel=0`,
          };
        }
      }
      const v = parsed.searchParams.get("v");
      if (v) {
        return {
          kind: "IFRAME",
          src: `https://www.youtube.com/embed/${v}?rel=0`,
        };
      }
    }
    if (host === "youtu.be") {
      const id = parsed.pathname.replace("/", "").trim();
      if (id) {
        return {
          kind: "IFRAME",
          src: `https://www.youtube.com/embed/${id}?rel=0`,
        };
      }
    }
    if (host.includes("vimeo.com") && !host.includes("player.vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return {
          kind: "IFRAME",
          src: `https://player.vimeo.com/video/${id}`,
        };
      }
    }
  } catch {
    // Fallback to direct iframe
  }

  return { kind: "IFRAME", src: url };
}

export function ResourceViewerModal({
  resource,
  locale,
  onClose,
}: {
  resource: ViewerResourceItem | null;
  locale: "en" | "hi";
  onClose: () => void;
}) {
  const [pptEngine, setPptEngine] = useState<"OFFICE" | "GDOCS">("OFFICE");

  useEffect(() => {
    if (!resource) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [resource, onClose]);

  if (!resource) return null;

  const displayTitle =
    locale === "hi" && resource.titleHi ? resource.titleHi : resource.title;
  const displayDesc =
    locale === "hi" && resource.descriptionHi
      ? resource.descriptionHi
      : resource.description;
  const typeUpper = resource.resourceType.toUpperCase();
  const cleanPath = resource.url.split("?")[0].toLowerCase();
  const isRemoteHttp =
    resource.url.startsWith("http://") || resource.url.startsWith("https://");
  const isPowerPointFile =
    cleanPath.endsWith(".ppt") || cleanPath.endsWith(".pptx");

  const renderContent = () => {
    if (typeUpper === "VIDEO") {
      const videoInfo = getVideoEmbedInfo(resource.url);
      if (videoInfo.kind === "HTML5") {
        return (
          <video
            controls
            autoPlay
            playsInline
            src={videoInfo.src}
            className="w-full h-full rounded-xl bg-black"
          />
        );
      }
      return (
        <iframe
          src={videoInfo.src}
          title={displayTitle}
          className="w-full h-full rounded-xl border border-slate-200 bg-black"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      );
    }

    if (typeUpper === "PDF" || cleanPath.endsWith(".pdf")) {
      return (
        <object
          data={resource.url}
          type="application/pdf"
          className="w-full h-full rounded-xl border border-slate-200 bg-white"
        >
          <iframe
            src={resource.url}
            title={displayTitle}
            className="w-full h-full rounded-xl border border-slate-200 bg-white"
          />
        </object>
      );
    }

    if (typeUpper === "PPT" && isPowerPointFile) {
      if (isRemoteHttp) {
        const viewerSrc =
          pptEngine === "OFFICE"
            ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(
                resource.url
              )}`
            : `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(
                resource.url
              )}`;
        return (
          <div className="flex flex-col h-full gap-2">
            <div className="flex items-center justify-between text-xs px-1">
              <span className="text-slate-500">
                {locale === "hi"
                  ? "लाइव स्लाइड व्यूअर"
                  : "Live Presentation Viewer"}
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPptEngine("OFFICE")}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    pptEngine === "OFFICE"
                      ? "bg-[#0c2d57] text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  Office Viewer
                </button>
                <button
                  type="button"
                  onClick={() => setPptEngine("GDOCS")}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    pptEngine === "GDOCS"
                      ? "bg-[#0c2d57] text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  Google Docs Viewer
                </button>
              </div>
            </div>
            <iframe
              src={viewerSrc}
              title={displayTitle}
              className="w-full flex-1 rounded-xl border border-slate-200 bg-white"
            />
          </div>
        );
      }

      return (
        <div className="h-full rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center p-8 text-center space-y-4">
          <FileText className="w-12 h-12 text-[#ea580c]" />
          <div className="max-w-md space-y-1">
            <h4 className="font-bold text-slate-900 text-base">
              {displayTitle}
            </h4>
            <p className="text-xs text-slate-600">
              {locale === "hi"
                ? "स्थानीय PowerPoint (.ppt/.pptx) फ़ाइल को डाउनलोड करें या नए टैब में खोलें।"
                : "Local PowerPoint (.ppt/.pptx) decks download directly from the server."}
            </p>
          </div>
          <a
            href={resource.url}
            download
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0c2d57] hover:bg-[#133e75] text-white text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            <span>
              {locale === "hi" ? "स्लाइड डेक डाउनलोड करें" : "Download Slide Deck"}
            </span>
          </a>
        </div>
      );
    }

    // HTML slide decks, study materials, or other embeddable URLs
    return (
      <iframe
        src={resource.url}
        title={displayTitle}
        className="w-full h-full rounded-xl border border-slate-200 bg-white"
      />
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl h-[86vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#154c8a]">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-100 text-[#0c2d57]">
                {typeUpper === "VIDEO" ? (
                  <Video className="w-3 h-3 text-[#ea580c]" />
                ) : (
                  <FileText className="w-3 h-3" />
                )}
                <span>{formatEnumLabel(resource.resourceType, locale)}</span>
              </span>
              {resource.subject && <span>• {resource.subject}</span>}
              {resource.fileSizeLabel && <span>• {resource.fileSizeLabel}</span>}
            </div>
            <h3 className="font-bold text-sm sm:text-base text-slate-900 truncate mt-0.5">
              {displayTitle}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={resource.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-[#0c2d57]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {locale === "hi"
                  ? "नए टैब में खोलें / डाउनलोड"
                  : "Open in New Tab / Download"}
              </span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 cursor-pointer"
              aria-label="Close viewer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {displayDesc && (
          <div className="px-5 py-2 bg-blue-50/50 border-b border-slate-100 text-xs text-slate-600">
            {displayDesc}
          </div>
        )}

        <div className="flex-1 p-3 sm:p-4 bg-slate-100 overflow-hidden">
          {renderContent()}
        </div>
      </div>
    </div>
  );
}
