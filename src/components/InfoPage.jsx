import React from "react";
import { pageContent } from "../data/pages.js";
import Arrow from "./Arrow.jsx";
import ContactForm from "./ContactForm.jsx";
import NoticeList from "./NoticeList.jsx";
import ProgramCards from "./ProgramCards.jsx";
import SiteLink from "./SiteLink.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useSiteContent } from "../context/SiteContentContext.jsx";
import { siteConfig } from "../data/siteConfig.js";

export default function InfoPage({ path, setPage, searchQuery = "", children }) {
  const { t } = useLanguage();
  const { content, loading } = useSiteContent();
  const info = pageContent[path];

  return (
    <main>
      <section className="page-banner">
        <div className="shell">
          <div className="breadcrumbs"><SiteLink to="/" setPage={setPage}>{t("Home")}</SiteLink><span>/</span><span>{t(info.title)}</span></div>
          <p className="eyebrow eyebrow-light">{t(info.eyebrow)}</p>
          <h1>{t(info.title)}</h1>
          <p>{t(info.intro)}</p>
        </div>
      </section>
      <section className="shell interior-content">
        {path === "/contact" && (
          <address className="official-contact-details">
            <strong>{t(content?.institutionName || siteConfig.institutionName)}</strong>
            <span>{t("Official address")}:</span>
            {(content?.addressLines?.length ? content.addressLines : siteConfig.addressLines).map((line) => <span key={line}>{line}</span>)}
            {content?.officeEmail && <a href={`mailto:${content.officeEmail}`}>{t("Official email")}: {content.officeEmail}</a>}
            {content?.officePhone && <a href={`tel:${content.officePhone.replace(/[^\d+]/g, "")}`}>{t("Office phone")}: {content.officePhone}</a>}
            {content?.officeHours && <span>{t("Office hours")}: {content.officeHours}</span>}
          </address>
        )}
        {path === "/departments" && <ProgramCards />}
        {path === "/notices" && <NoticeList initialFilter={searchQuery} setPage={setPage} />}
        {path === "/gallery" && (
          <div className="gallery-grid">
            {loading && <p role="status">Loading gallery…</p>}
            {content?.gallery.map((image) => (
              <figure className="gallery-item" key={image.id}>
                <img src={image.imageUrl} alt={image.altText} loading="lazy" />
                <figcaption>{image.caption}</figcaption>
              </figure>
            ))}
            {!loading && content?.gallery.length === 0 && <p>{t("No official campus photos are currently available.")}</p>}
          </div>
        )}
        {info.sections.length > 0 && (
          <div className="info-grid">
            {info.sections.map(([title, description], index) => (
              <article className="info-card" key={title}>
                <span className="info-number">{String(index + 1).padStart(2, "0")}</span>
                <h2>{t(title)}</h2><p>{t(description)}</p>
              </article>
            ))}
          </div>
        )}
        {path === "/contact" && <ContactForm />}
        {path === "/contact" && (
          <section className="contact-map" aria-labelledby="contact-map-heading">
            <h2 id="contact-map-heading">{t("Find us")}</h2>
            <iframe
              title={t("Google Maps location for Government Polytechnic Ayodhya")}
              src={content?.googleMapsEmbedUrl || siteConfig.googleMapsEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
            <a href={content?.googleMapsUrl || siteConfig.googleMapsUrl} target="_blank" rel="noopener noreferrer">{t("Open in Google Maps")} ↗</a>
          </section>
        )}
        {children}
        {path === "/admissions" && <SiteLink className="button button-primary" to="/notices" setPage={setPage}>{t("View current notices")} <Arrow /></SiteLink>}
        {path === "/training-placement" && <SiteLink className="button button-primary" to="/notices" setPage={setPage}>{t("Browse institute notices")} <Arrow /></SiteLink>}
        {path === "/student-corner" && <SiteLink className="button button-primary" to="/notices" setPage={setPage}>{t("Browse institute notices")} <Arrow /></SiteLink>}
      </section>
      {path !== "/contact" && <section className="page-cta">
        <div className="shell page-cta-inner">
          <div><p className="eyebrow">{t("Have a question?")}</p><h2>{t("We're here to help you take the next step.")}</h2></div>
          <SiteLink to="/contact" className="button button-primary" setPage={setPage}>{t("Contact the institute")} <Arrow /></SiteLink>
        </div>
      </section>}
    </main>
  );
}
