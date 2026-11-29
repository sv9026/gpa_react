import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function AuditLogManager({ token, onSessionChange }) {
  const { t } = useLanguage();
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest("/admin/audit", { token })
      .then((result) => { if (active) setEvents(result); })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.status === 401) onSessionChange(null);
        setError(requestError.message || "Audit events could not be loaded.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, onSessionChange]);

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading"><div><p className="staff-eyebrow">ACCOUNTABILITY</p><h2>Recent audit events</h2></div></div>
      <p className="staff-guidance">Only action names and record identifiers are stored here; passwords and grievance text are never recorded in the audit log.</p>
      {loading && <p role="status">{t("Loading audit events…")}</p>}
      {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
      <div className="staff-record-list">
        {events.map((event) => (
          <article className="staff-record" key={event.id}>
            <div><strong>{event.action}</strong><span>{event.actorEmail}</span><small>{event.resourceType}{event.resourceId ? ` · ${event.resourceId}` : ""} · {new Date(event.createdAt).toLocaleString()}</small></div>
          </article>
        ))}
        {!loading && !error && events.length === 0 && <p>{t("No audit events have been recorded yet.")}</p>}
      </div>
    </section>
  );
}
