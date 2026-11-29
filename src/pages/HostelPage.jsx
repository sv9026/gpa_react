import React from "react";
import SiteLink from "../components/SiteLink.jsx";
import HostelPublicSection from "./HostelPublicSection.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function HostelPage({ setPage }) {
  const { t } = useLanguage();

  return (
    <main>
      <section className="page-banner">
        <div className="shell">
          <div className="breadcrumbs">
            <SiteLink to="/" setPage={setPage}>{t("Home")}</SiteLink>
            <span>/</span>
            <SiteLink to="/facilities" setPage={setPage}>{t("Facilities")}</SiteLink>
            <span>/</span>
            <span>{t("Hostel")}</span>
          </div>
          <p className="eyebrow eyebrow-light">{t("STUDENT RESIDENCE")}</p>
          <h1>{t("Hostel")}</h1>
          <p>{t("Hostel accommodation capacity, staff contacts and photographs.")}</p>
        </div>
      </section>
      <section className="shell interior-content hostel-page-content">
        <HostelPublicSection showHeading={false} />
      </section>
    </main>
  );
}
