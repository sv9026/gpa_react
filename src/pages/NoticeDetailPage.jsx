import React, { useEffect, useState } from "react";
import Arrow from "../components/Arrow.jsx";
import SiteLink from "../components/SiteLink.jsx";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function NoticeDetailPage({ noticeId, setPage }) {
  const { language, t } = useLanguage();
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");

    const controller = new AbortController();
    apiRequest("/notices", { signal: controller.signal })
      .then((notices) => {
        const currentNotice = notices.find((item) => String(item.id) === noticeId) || null;
        setNotice(currentNotice);
        if (!currentNotice) setError("This notice could not be found. It may have been withdrawn or archived.");
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          console.warn("Notice details could not be loaded.", requestError);
          setError("Notice details could not be loaded. Please try again later.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [noticeId]);

  return (
    <main>
      <section className="page-banner">
        <div className="shell">
          <div className="breadcrumbs">
            <SiteLink to="/" setPage={setPage}>{t("Home")}</SiteLink>
            <span>/</span>
            <SiteLink to="/notices" setPage={setPage}>{t("Notices")}</SiteLink>
            <span>/</span>
            <span>{notice ? t(notice.title) : t("Notice details")}</span>
          </div>
          <p className="eyebrow eyebrow-light">{notice ? t(notice.category) : t("Notice")}</p>
          <h1>{notice ? t(notice.title) : t("Notice details")}</h1>
          {notice?.publishedAt && <p>{new Date(notice.publishedAt).toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN")}</p>}
        </div>
      </section>
      <section className="shell interior-content">
        {loading && <p role="status">{t("Loading notice…")}</p>}
        {error && <p className="api-error" role="alert">{t(error)}</p>}
        {notice && (
          <article className="notice-detail-card">
            <div className="notice-detail-body">
              {notice.content || t("No additional details are available for this notice.")}
            </div>
            {notice.attachmentUrl && (
              <section className="notice-attachment">
                <h2>{t("Attached PDF preview")}</h2>
                <iframe
                  className="notice-pdf-preview"
                  src={notice.attachmentUrl}
                  title={`${t("PDF preview")} · ${t(notice.title)}`}
                  loading="lazy"
                />
                <a className="notice-pdf-full-link" href={notice.attachmentUrl} target="_blank" rel="noopener noreferrer">
                  {notice.attachmentName || t("View PDF online")} <Arrow diagonal />
                </a>
              </section>
            )}
            {notice.link && (
              <p className="notice-related-link">
                <a href={notice.link} target="_blank" rel="noopener noreferrer">{t("Open related list or link")} <Arrow diagonal /></a>
              </p>
            )}
          </article>
        )}
      </section>
    </main>
  );
}
