import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function GrievanceManager({ token, onSessionChange }) {
  const { t } = useLanguage();
  const [grievances, setGrievances] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  async function load() {
    setLoading(true);
    try {
      setGrievances(await apiRequest("/principal/grievances", { token }));
      setError("");
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "Grievances could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [token]);

  async function updateStatus(grievance, status) {
    setSavingId(grievance.id);
    setError("");
    setSuccess("");
    try {
      await apiRequest(`/principal/grievances/${grievance.id}/status`, {
        token,
        method: "PATCH",
        body: { status },
      });
      await load();
      setSuccess(t("Grievance #{id} updated.").replace("{id}", grievance.id));
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The grievance status could not be updated.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading"><div><p className="staff-eyebrow">CONFIDENTIAL · PRINCIPAL ONLY</p><h2>Student grievances</h2></div></div>
      {loading && <p role="status">{t("Loading grievances…")}</p>}
      {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
      {success && <p className="staff-message is-success" role="status">{t(success)}</p>}
      <div className="staff-record-list">
        {!loading && grievances.length === 0 && <p>{t("No student grievances have been submitted.")}</p>}
        {grievances.map((grievance) => (
          <article className="staff-record grievance-record" key={grievance.id}>
            <div>
              <strong>#{grievance.id} · {grievance.title}</strong>
              <span>{grievance.studentName} · Roll no. {grievance.rollNumber}</span>
              <small>{grievance.email} · {grievance.phone} · {grievance.category} · {new Date(grievance.submittedAt).toLocaleString()}</small>
              <p>{grievance.description}</p>
              <label>Status
                <select value={grievance.status} onChange={(event) => updateStatus(grievance, event.target.value)} disabled={savingId === grievance.id}>
                  <option value="NEW">New</option><option value="IN_REVIEW">In review</option><option value="RESOLVED">Resolved</option>
                </select>
              </label>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
