import React, { useEffect, useState } from "react";
import { programs } from "../data/programs.js";
import Arrow from "./Arrow.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { apiRequest } from "../api/client.js";

export default function ProgramCards({ fallbackOnError = false }) {
  const { t } = useLanguage();
  const [departments, setDepartments] = useState(fallbackOnError ? programs : []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/departments", { signal: controller.signal })
      .then(setDepartments)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const cards = departments.map((department, index) => {
    const existing = programs.find((program) => program.code === department.code);
    return {
      ...existing,
      ...department,
      icon: existing?.icon || "◈",
      qualification: existing?.qualification || "Department",
      slug: existing?.slug || null,
      iconIndex: index,
    };
  });

  return (
    <div className="program-grid">
      {loading && <p role="status">{t("Loading current department information…")}</p>}
      {error && !fallbackOnError && <p role="alert">{t("Department information could not be loaded. Please try again later.")}</p>}
      {!loading && !error && cards.length === 0 && <p className="empty-state">{t("No departments are currently listed.")}</p>}
      {cards.map((program) => (
        <article className="program-card" key={program.code}>
          <div className={`program-icon icon-${program.iconIndex % 4}`}>{program.icon}</div>
          <span className="program-code">{t(program.qualification)} · {program.code}</span>
          <h3>{t(program.name)}</h3>
          <p>{t(program.description || "")}</p>
          {program.slug && <a href={`#/departments/${program.slug}`} className="card-link">{t("Explore department")} <Arrow /></a>}
        </article>
      ))}
    </div>
  );
}
