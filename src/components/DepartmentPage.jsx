import React, { useEffect, useState } from "react";
import { departments } from "../data/departments.js";
import ProfileCard from "./ProfileCard.jsx";
import SiteLink from "./SiteLink.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { apiRequest } from "../api/client.js";

export default function DepartmentPage({ departmentId, setPage }) {
  const { t } = useLanguage();
  const department = departments[departmentId];
  const [departmentData, setDepartmentData] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/departments", { signal: controller.signal })
      .then((items) => {
        const current = items.find((item) => item.code === department.code);
        setDepartmentData(current || null);
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          console.warn("Department intake details unavailable; static department information remains visible.", requestError);
        }
      });
    return () => controller.abort();
  }, [department.code]);

  const intakeRows = [
    ["Regular sanctioned seats", departmentData?.regularSeats],
    ["EWS seats", departmentData?.ewsSeats],
    ["TFW seats", departmentData?.tfwSeats],
    ["Lateral-entry seats", departmentData?.lateralEntrySeats],
  ].filter(([, seats]) => Number.isInteger(seats) && seats >= 0);

  return (
    <main>
      <section className="page-banner department-banner">
        <div className="shell">
          <div className="breadcrumbs">
            <SiteLink to="/" setPage={setPage}>{t("Home")}</SiteLink><span>/</span>
            <SiteLink to="/departments" setPage={setPage}>{t("Departments")}</SiteLink><span>/</span>
            <span>{t(department.name)}</span>
          </div>
          <p className="eyebrow eyebrow-light">{t("Department")} · {t(department.qualification)} {department.code}</p>
          <h1>{t(department.name)}</h1>
          <p>{t(department.description)}</p>
        </div>
      </section>

      <nav className="department-tabs shell" aria-label={`${t(department.name)} ${t("page sections")}`}>
        <a href="#department-overview">{t("Overview")}</a>
        <a href="#training-placement">{t("TPO & placements")}</a>
        <a href="#department-gallery">{t("Gallery")}</a>
      </nav>

      <section id="department-overview" className="shell department-overview">
        <p className="eyebrow">{t("Learn through practice")}</p>
        <h2>{t("Explore")} {t(department.name)}</h2>
        <p>{t("Combine classroom learning with practical activities, teamwork and projects. Contact the institute to confirm current programme details, facilities and admission requirements.")}</p>
      </section>

      {intakeRows.length > 0 && (
        <section className="department-intake" aria-labelledby="department-intake-heading">
          <div className="shell">
            <p className="eyebrow">{t("Admissions")}</p>
            <h2 id="department-intake-heading">{t("Sanctioned intake")}</h2>
            <table className="intake-table">
              <thead><tr><th scope="col">{t("Seat category")}</th><th scope="col">{t("Seats")}</th></tr></thead>
              <tbody>
                {intakeRows.map(([label, seats]) => (
                  <tr key={label}><th scope="row">{t(label)}</th><td>{seats.toLocaleString()}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section id="training-placement" className="shell tpo-section">
        <div className="tpo-heading">
          <p className="eyebrow">{t("Career guidance")}</p>
          <h2>{t("Training & Placement")}</h2>
          <ProfileCard initials="TPO" name="Training & Placement Officer" role={department.name} compact showNote={false} />
        </div>
        <div className="tpo-content">
          <h3>{t("Connect learning with opportunity.")}</h3>
          <p>{t("The Training and Placement Officer (TPO) supports students with career guidance, workplace readiness and information about internships and employment opportunities.")}</p>
          <p className="content-note">{t("Check official institute notices for current TPO contacts, recruitment schedules and eligibility requirements.")}</p>
          <SiteLink className="button button-primary" to="/training-placement" setPage={setPage}>{t("Training & Placement details")}</SiteLink>
        </div>
      </section>

      <section id="department-gallery" className="department-gallery-section">
        <div className="shell">
          <div className="section-heading">
            <div><p className="eyebrow">{t("Department life")}</p><h2>{t("Gallery")}</h2></div>
          </div>
          {department.gallery.length === 0 && <p className="content-note">{t("No official photos for this department are currently available.")}</p>}
          {department.gallery.length > 0 && <div className="department-gallery">
            {department.gallery.map((photo) => (
              <figure key={photo.src}>
                <img src={photo.src} alt={t(photo.alt)} loading="lazy" />
                <figcaption>{t(photo.alt)}</figcaption>
              </figure>
            ))}
          </div>}
        </div>
      </section>
    </main>
  );
}
