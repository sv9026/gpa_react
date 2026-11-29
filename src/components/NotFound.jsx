import React from "react";
import Arrow from "./Arrow.jsx";
import SiteLink from "./SiteLink.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function NotFound({ setPage }) {
  const { t } = useLanguage();
  return (
    <main className="not-found">
      <p className="eyebrow">{t("Page not found")}</p>
      <h1>{t("Let's get you back on track.")}</h1>
      <SiteLink to="/" className="button button-primary" setPage={setPage}>{t("Back to home")} <Arrow /></SiteLink>
    </main>
  );
}
