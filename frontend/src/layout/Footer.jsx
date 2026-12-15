import { useLanguage } from "../i18n/LanguageContext.jsx";
import React from "react";

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="flex flex-col sm:flex-row items-center justify-between gap-2 px-1 py-4 text-xs text-slate-400">
      <p>{t("© 2026 HFL Logistics. All rights reserved.")}</p>
      <div className="flex items-center gap-4">
        <a className="hover:text-slate-600" href="#">{t("Privacy")}</a>
        <a className="hover:text-slate-600" href="#">{t("Terms")}</a>
        <a className="hover:text-slate-600" href="#">{t("Help")}</a>
        <a className="hover:text-slate-600" href="#">{t("Contact")}</a>
        <span className="italic text-slate-500 font-medium hidden sm:inline">{t("Logistics Moves the World")}</span>
      </div>
    </footer>
  );
}
