import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

const categories = [
  ["TEACHING", "Teaching staff"],
  ["NON_TEACHING", "Non-teaching staff"],
  ["OFFICE", "Office staff"],
];

const employmentLabels = {
  PERMANENT: "Permanent",
  GUEST: "Guest",
  CONTRACTUAL: "Contractual",
};

function formatDate(date, locale) {
  return date
    ? new Date(`${date}T00:00:00`).toLocaleDateString(locale)
    : "";
}

export default function StaffDirectoryPage() {
  const { language, t } = useLanguage();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/staff-profiles", { signal: controller.signal })
      .then(setProfiles)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Staff profiles could not be loaded. Please try again later.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const locale = language === "hi" ? "hi-IN" : "en-IN";

  return (
    <main>
      <section className="page-banner">
        <div className="shell">
          <p className="eyebrow eyebrow-light">{t("GOVERNMENT POLYTECHNIC · AYODHYA")}</p>
          <h1>{t("Staff directory")}</h1>
          <p>{t("Meet the teaching, non-teaching and office staff of Government Polytechnic, Ayodhya.")}</p>
        </div>
      </section>
      <section className="shell staff-directory-content">
        {loading && <p className="empty-state" role="status">{t("Loading staff profiles…")}</p>}
        {error && <p className="api-error" role="alert">{t(error)}</p>}
        {!loading && !error && profiles.length === 0 && <p className="empty-state">{t("No staff profiles are currently available.")}</p>}
        {!loading && !error && categories.map(([category, title]) => {
          const staff = profiles.filter((profile) => profile.category === category);
          if (staff.length === 0) return null;
          return (
            <section className="staff-directory-group" key={category}>
              <h2>{t(title)}</h2>
              <div className="staff-profile-grid">
                {staff.map((profile) => (
                  <article className="public-staff-profile" key={profile.id}>
                    {profile.imageUrl
                      ? <img className="public-staff-image" src={profile.imageUrl} alt={profile.name} loading="lazy" />
                      : <div className="public-staff-image public-staff-placeholder" aria-hidden="true">{profile.name.slice(0, 1)}</div>}
                    <div className="public-staff-details">
                      <h3>{profile.name}</h3>
                      {profile.designation && <p className="public-staff-designation">{t(profile.designation)}</p>}
                      {profile.qualification && <p>{t("Qualification")}: {t(profile.qualification)}</p>}
                      {profile.department && <p>{t("Department")}: {t(profile.department)}</p>}
                      {profile.appointmentYear && <p>{t("Year of appointment")}: {profile.appointmentYear}</p>}
                      {profile.employmentType && <p>{t("Employment type")}: {t(employmentLabels[profile.employmentType] || profile.employmentType)}</p>}
                      {profile.staffGroup && <p>{t("Group")}: {t(profile.staffGroup)}</p>}
                      {profile.joiningDate && <p>{t("Date of joining")}: {formatDate(profile.joiningDate, locale)}</p>}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </section>
    </main>
  );
}
