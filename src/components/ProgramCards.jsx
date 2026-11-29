import React, { useEffect, useState } from "react";
import { programs } from "../data/programs.js";
import Arrow from "./Arrow.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { apiRequest } from "../api/client.js";

export default function ProgramCards() {
  const { t } = useLanguage();
  const [departments, setDepartments] = useState(programs);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/departments", { signal: controller.signal })
      .then((items) => {
        if (Array.isArray(items)) setDepartments(items);
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          console.warn("Department list unavailable; showing built-in department information.", requestError);
          setDepartments(programs);
        }
      })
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
      description: department.description || existing?.description || "",
      iconIndex: index,
    };
  });

  return (
    <div className="program-grid">
      {cards.length === 0 && <p className="empty-state">{t("No departments are currently listed.")}</p>}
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
