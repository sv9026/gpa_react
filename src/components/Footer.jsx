import React from "react";
import { navigation } from "../data/navigation.js";
import SiteLink from "./SiteLink.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useSiteContent } from "../context/SiteContentContext.jsx";
import { siteConfig } from "../data/siteConfig.js";

export default function Footer({ setPage }) {
  const { t } = useLanguage();
  const { content } = useSiteContent();
  return (
    <footer className="site-footer">
      <div className="shell footer-main">
        <div className="footer-brand"><div>
          <strong>{t("Government Polytechnic")}</strong>
          <span>{t("Ayodhya, Uttar Pradesh")}</span>
          <small className="footer-motto">कर्मेशु कौशलम्</small>
          <address className="footer-address">
            <a href={siteConfig.institutionUrl} target="_blank" rel="noopener noreferrer">{t(siteConfig.institutionName)}</a>
            {siteConfig.addressLines.map((line) => <span key={line}>{line}</span>)}
          </address>
        </div></div>
        <p className="footer-mission">{t("A public institution for technical learning, practical skills and service to our community.")}</p>
        <div className="footer-links"><h3>{t("Explore")}</h3><div>{navigation.slice(1, 7).map((item) => <SiteLink key={item.path} to={item.path} setPage={setPage}>{t(item.label)}</SiteLink>)}</div></div>
        <div className="footer-links"><h3>{t("Information")}</h3><div><SiteLink to="/notices" setPage={setPage}>{t("Notices")}</SiteLink><SiteLink to="/contact" setPage={setPage}>{t("Contact")}</SiteLink><SiteLink to="/student-corner" setPage={setPage}>{t("Student corner")}</SiteLink><SiteLink to="/scholarship" setPage={setPage}>{t("Student scholarship portal")}</SiteLink><SiteLink to="/grievance" setPage={setPage}>{t("File a grievance")}</SiteLink><a href={siteConfig.googleMapsUrl} target="_blank" rel="noopener noreferrer">{t("Google Maps location")} ↗</a><SiteLink to="/staff" setPage={setPage}>{t("Staff portal")}</SiteLink></div></div>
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
      <div className="footer-bottom"><div className="shell"><span>© {new Date().getFullYear()} {t("Government Polytechnic, Ayodhya")}</span><span>{t("Government of Uttar Pradesh")} <i>·</i> {t("Technical Education")}</span><a href="#/">{t("Back to top")} ↑</a></div></div>
    </footer>
  );
}
