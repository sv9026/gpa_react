import React, { useEffect, useState } from "react";
import SiteLink from "../components/SiteLink.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import { navigation } from "../data/navigation.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import { apiRequest } from "../api/client.js";

export default function SitemapPage({ setPage }) {
  const { t } = useLanguage();
  const [siteMenu, setSiteMenu] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/site-menu", { signal: controller.signal })
      .then(setSiteMenu)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          console.warn("Sitemap custom pages could not be loaded.", requestError);
        }
      });
    return () => controller.abort();
  }, []);

  return (
    <main>
      <section className="page-banner">
        <div className="shell">
          <p className="eyebrow eyebrow-light">{t("Website information")}</p>
          <h1>{t("HTML sitemap")}</h1>
          <p>{t("Browse the main pages and sections available on this website.")}</p>
        </div>
      </section>
      <section className="shell interior-content">
        <SectionHeading eyebrow="Website navigation" title="All pages" />
        <ul className="html-sitemap">
          {navigation.map((item) => (
            <li key={item.path}>
              <SiteLink to={item.path} setPage={setPage}>{t(item.label)}</SiteLink>
              {item.children?.length > 0 && (
                <ul>
                  {item.children.map((child) => (
                    <li key={child.path}>
                      <SiteLink to={child.path} setPage={setPage}>{t(child.label)}</SiteLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
          {siteMenu.map((section) => (
            <li key={section.id}>
              <SiteLink to={`/site-menu/${section.id}`} setPage={setPage}>{section.title}</SiteLink>
              {section.children?.length > 0 && (
                <ul>
                  {section.children.map((entry) => (
                    <li key={entry.id}>
                      <SiteLink to={`/site-menu/${entry.id}`} setPage={setPage}>{entry.title}</SiteLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
          <li><SiteLink to="/sitemap" setPage={setPage}>{t("HTML sitemap")}</SiteLink></li>
        </ul>
      </section>
    </main>
  );
}
