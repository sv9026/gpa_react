import React, { useEffect, useState } from "react";
import SiteLink from "./SiteLink.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { apiRequest } from "../api/client.js";

export default function AnnouncementBar({ setPage }) {
  const { t } = useLanguage();
  const [latestNotice, setLatestNotice] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/notices", { signal: controller.signal })
      .then((notices) => setLatestNotice(notices[0] || null))
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          console.warn("The latest notice could not be loaded.", requestError);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading || !latestNotice) return null;

  const message = `${t(latestNotice.category)}: ${t(latestNotice.title)}`;

  return (
    <div className="announcement-bar">
      <div className="shell announcement-inner">
        <span className="announcement-new">{t("NOTICE")}</span>
        <div className="announcement-window" aria-label={`${t("Latest notice")}: ${message}`}>
          <div className="announcement-track">
            <span className="announcement-copy">{message}<i>✦</i></span>
            <span className="announcement-copy" aria-hidden="true">{message}<i>✦</i></span>
          </div>
        </div>
        <SiteLink className="announcement-link" to="/notices" setPage={setPage}>{t("Latest notices")} <span aria-hidden="true">→</span></SiteLink>
      </div>
    </div>
  );
}
