"use client";

import React from "react";
import { useLanguage } from "./LanguageProvider";

export function PortalFooter() {
  const { t } = useLanguage();

  return (
    <footer className="bg-[#0c2d57] text-slate-300 border-t border-slate-800 mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <p className="text-center sm:text-left">{t.footerText}</p>
        <p className="text-slate-400">
          Digital Capacity Building &amp; Competency Management Prototype
        </p>
      </div>
    </footer>
  );
}
