import React from "react";
import Arrow from "./Arrow.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function SectionHeading({ eyebrow, title, action, setPage }) {
  const { t } = useLanguage();
  return (
    <div className="section-heading">
      <div><p className="eyebrow">{t(eyebrow)}</p><h2>{t(title)}</h2></div>
      {action && <a className="text-link" href={action.href} onClick={(event) => {
        event.preventDefault();
        const path = action.href.replace(/^#/, "");
        window.location.hash = path;
        setPage(path);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}>{t(action.label)} <Arrow /></a>}
    </div>
  );
}
