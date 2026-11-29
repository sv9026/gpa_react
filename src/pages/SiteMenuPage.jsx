import React, { useEffect, useState } from "react";
import SiteLink from "../components/SiteLink.jsx";
import { apiUrl, apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

function flattenMenu(sections) {
  return sections.flatMap((section) => [
    { ...section, parentId: null, parentTitle: null },
    ...section.children.map((entry) => ({ ...entry, parentId: section.id, parentTitle: section.title })),
  ]);
}

export default function SiteMenuPage({ itemId, setPage }) {
  const { t } = useLanguage();
  const [item, setItem] = useState(null);
  const [parent, setParent] = useState(null);
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/site-menu", { signal: controller.signal })
      .then((sections) => {
        const flatMenu = flattenMenu(sections);
        const selected = flatMenu.find((entry) => String(entry.id) === itemId) || null;
        setItem(selected);
        setParent(selected?.parentId ? flatMenu.find((entry) => entry.id === selected.parentId) || null : null);
        setChildren(selected?.children || []);
        if (!selected) setError("This menu page could not be found.");
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          console.warn("Custom menu details could not be loaded.", requestError);
          setError("Custom menu details could not be loaded. Please try again later.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [itemId]);

  return (
    <main>
      <section className="page-banner">
        <div className="shell">
          <div className="breadcrumbs">
            <SiteLink to="/" setPage={setPage}>{t("Home")}</SiteLink>
            <span>/</span>
            {parent && <><SiteLink to={`/site-menu/${parent.id}`} setPage={setPage}>{parent.title}</SiteLink><span>/</span></>}
            <span>{item?.title || t("Custom menu")}</span>
          </div>
          <p className="eyebrow eyebrow-light">{t("INFORMATION")}</p>
          <h1>{item?.title || t("Custom menu")}</h1>
        </div>
      </section>
      <section className="shell interior-content">
        {loading && <p role="status">{t("Loading menu information…")}</p>}
        {error && <p className="api-error" role="alert">{t(error)}</p>}
        {item && (
          <article className="site-menu-detail">
            {item.description && <p className="site-menu-description">{item.description}</p>}
            {children.length > 0 && (
              <section className="site-menu-children" aria-label={t("Related information")}>
                <h2>{t("Related information")}</h2>
                <ul>
                  {children.map((entry) => (
                    <li key={entry.id}><SiteLink to={`/site-menu/${entry.id}`} setPage={setPage}>{entry.title}</SiteLink></li>
                  ))}
                </ul>
              </section>
            )}
            {item.attachmentUrl && (
              <section className="site-menu-pdf">
                <h2>{t("PDF preview")}</h2>
                <iframe
                  src={`${apiUrl(`/site-menu/${item.id}/attachment`)}#toolbar=0&navpanes=0`}
                  title={`${t("PDF preview")} · ${item.title}`}
                  loading="lazy"
                />
                <p>{item.attachmentName}</p>
              </section>
            )}
          </article>
        )}
      </section>
    </main>
  );
}
