import React, { useEffect, useState } from "react";
import { navigation } from "../data/navigation.js";
import SiteLink from "./SiteLink.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useSiteContent } from "../context/SiteContentContext.jsx";
import { siteConfig } from "../data/siteConfig.js";
import { apiRequest } from "../api/client.js";

export default function Footer({ setPage }) {
  const { t, language } = useLanguage();
  const { content } = useSiteContent();
  const [siteMenu, setSiteMenu] = useState([]);
  const institutionName = content?.institutionName || siteConfig.institutionName;
  const addressLines = content?.addressLines?.length ? content.addressLines : siteConfig.addressLines;
  const lastUpdated = content?.updatedAt ? new Date(content.updatedAt) : null;

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/site-menu", { signal: controller.signal })
      .then(setSiteMenu)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          console.warn("Footer policy and disclosure links could not be loaded.", requestError);
        }
      });
    return () => controller.abort();
  }, []);

  return (
    <footer className="site-footer">
      <div className="shell footer-main">
        <div className="footer-brand"><div>
          <strong>{t(institutionName)}</strong>
          <span>{t("Ayodhya, Uttar Pradesh")}</span>
          <small className="footer-motto">कर्मेशु कौशलम्</small>
          <address className="footer-address">
            <a href={siteConfig.institutionUrl} target="_blank" rel="noopener noreferrer">{t(institutionName)}</a>
            {addressLines.map((line) => <span key={line}>{line}</span>)}
          </address>
        </div></div>
        <p className="footer-mission">{t("A public institution for technical learning, practical skills and service to our community.")}</p>
        <div className="footer-links"><h3>{t("Explore")}</h3><div>{navigation.slice(1, 7).map((item) => <SiteLink key={item.path} to={item.path} setPage={setPage}>{t(item.label)}</SiteLink>)}</div></div>
        <div className="footer-links">
          <h3>{t("Information")}</h3>
          <div>
            <SiteLink to="/notices" setPage={setPage}>{t("Notices")}</SiteLink>
            <SiteLink to="/contact" setPage={setPage}>{t("Contact")}</SiteLink>
            <SiteLink to="/student-corner" setPage={setPage}>{t("Student corner")}</SiteLink>
            <SiteLink to="/scholarship" setPage={setPage}>{t("Student scholarship portal")}</SiteLink>
            <SiteLink to="/grievance" setPage={setPage}>{t("File a grievance")}</SiteLink>
            <a href={content?.googleMapsUrl || siteConfig.googleMapsUrl} target="_blank" rel="noopener noreferrer">{t("Google Maps location")} ↗</a>
            <SiteLink to="/staff" setPage={setPage}>{t("Staff portal")}</SiteLink>
            <SiteLink to="/sitemap" setPage={setPage}>{t("HTML sitemap")}</SiteLink>
            {siteMenu.length > 0 && (
              <div className="footer-disclosures">
                <strong className="footer-disclosure-heading">{t("Policies & disclosures")}</strong>
                {siteMenu.map((section) => (
                  <div className="footer-disclosure-group" key={section.id}>
                    <SiteLink to={`/site-menu/${section.id}`} setPage={setPage}>{section.title}</SiteLink>
                    {section.children.map((entry) => (
                      <SiteLink key={entry.id} to={`/site-menu/${entry.id}`} setPage={setPage}>{entry.title}</SiteLink>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        {content.socialLinks?.length > 0 && (
          <div className="footer-links footer-social">
            <h3>{t("Follow us")}</h3>
            <div className="footer-social-links">
              {content.socialLinks.map((link) => (
                <a key={`${link.label}-${link.url}`} href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.label}<span aria-hidden="true"> ↗</span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="footer-bottom">
        <div className="shell">
          <span>© {new Date().getFullYear()} {t(institutionName)}</span>
          <span>
            {t("Government of Uttar Pradesh")} <i>·</i> {t(siteConfig.departmentName)}
            {lastUpdated && Number.isFinite(lastUpdated.getTime()) && (
              <> <i>·</i> {t("Last updated")}: {lastUpdated.toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN")}</>
            )}
          </span>
          <a href="#/">{t("Back to top")} ↑</a>
        </div>
        <p className="footer-ownership">{t(siteConfig.ownershipStatement)}</p>
      </div>
    </footer>
  );
}
