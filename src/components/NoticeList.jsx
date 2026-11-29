import React, { useEffect, useMemo, useState } from "react";
import Arrow from "./Arrow.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { apiRequest } from "../api/client.js";
import SiteLink from "./SiteLink.jsx";

export default function NoticeList({ compact = false, initialFilter = "", setPage }) {
  const { language, t } = useLanguage();
  const [filter, setFilter] = useState(initialFilter);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => setFilter(initialFilter), [initialFilter]);
  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/notices", { signal: controller.signal })
      .then(setNotices)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          console.warn("Notices could not be loaded.", requestError);
          setError("Notices could not be loaded. Please try again later.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const shown = useMemo(
    () => notices.filter((notice) =>
      `${notice.title} ${notice.category}`.toLowerCase().includes(filter.toLowerCase())),
    [notices, filter],
  );

  return (
    <div className="notice-list">
      {!compact && <input className="notice-search" type="search" placeholder={t("Filter notices...")} value={filter} onChange={(event) => setFilter(event.target.value)} aria-label={t("Filter notices...")} />}
      {loading && <p className="empty-state" role="status">{t("Loading notices…")}</p>}
      {error && <p className="api-error notice-load-error" role="alert">{t(error)}</p>}
      {!loading && !error && shown.length === 0 && <p className="empty-state">{filter ? t("No notices match your search. Try another keyword.") : t("No current notices are published. Please check back soon.")}</p>}
      {shown.map((notice) => (
        <article className="notice-item" key={notice.id}>
          <div className="notice-date"><span>{notice.publishedAt ? new Date(notice.publishedAt).getDate() : "—"}</span><b>{notice.publishedAt ? new Date(notice.publishedAt).toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", { month: "short", year: "numeric" }) : ""}</b></div>
          <div className="notice-copy">
            <span className="tag">{t(notice.category)}</span>
            <h3><SiteLink to={`/notices/${encodeURIComponent(notice.id)}`} setPage={setPage}>{t(notice.title)}</SiteLink></h3>
            <span className="notice-meta">{t("Notice")}</span>
          </div>
          <SiteLink
            className="notice-open-link"
            to={`/notices/${encodeURIComponent(notice.id)}`}
            setPage={setPage}
            aria-label={`${t("Read")} ${t(notice.title)}`}
          >
            <Arrow />
          </SiteLink>
          {notice.attachmentUrl && <a className="notice-pdf-link" href={notice.attachmentUrl} target="_blank" rel="noopener noreferrer">{t("View PDF online")}</a>}
        </article>
      ))}
    </div>
  );
}
