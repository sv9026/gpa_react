import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function PortalModuleManager({ token, onSessionChange }) {
  const { t } = useLanguage();
  const [settings, setSettings] = useState(null);
  const [academicYear, setAcademicYear] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest("/principal/modules", { token })
      .then((result) => {
        if (!active) return;
        setSettings(result);
        setAcademicYear(result.currentAcademicYear || "");
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.status === 401) onSessionChange(null);
        setError(requestError.message || "Module settings could not be loaded.");
      });
    return () => { active = false; };
  }, [token, onSessionChange]);

  async function save(event) {
    event.preventDefault();
    if (!settings) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const updated = await apiRequest("/principal/modules", {
        token,
        method: "PUT",
        body: {
          scholarshipsEnabled: settings.scholarshipsEnabled,
          grievancesEnabled: settings.grievancesEnabled,
          currentAcademicYear: academicYear,
        },
      });
      setSettings(updated);
      setAcademicYear(updated.currentAcademicYear || "");
      setSuccess("Portal module settings saved.");
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "Module settings could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading">
        <div><p className="staff-eyebrow">PORTAL CONTROLS</p><h2>Student modules</h2></div>
      </div>
      {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
      {success && <p className="staff-message is-success" role="status">{t(success)}</p>}
      {!settings ? <p role="status">{t("Loading module settings…")}</p> : (
        <form className="staff-form" onSubmit={save}>
          <label>
            Current scholarship academic year
            <input
              value={academicYear}
              onChange={(event) => setAcademicYear(event.target.value)}
              placeholder="2026-27"
              pattern="20[0-9]{2}-[0-9]{2}"
              maxLength={7}
              required
            />
          </label>
          <label className="module-toggle">
            <input
              type="checkbox"
              checked={settings.scholarshipsEnabled}
              onChange={(event) => setSettings({ ...settings, scholarshipsEnabled: event.target.checked })}
            />
            <span>Scholarship applications enabled</span>
          </label>
          <label className="module-toggle">
            <input
              type="checkbox"
              checked={settings.grievancesEnabled}
              onChange={(event) => setSettings({ ...settings, grievancesEnabled: event.target.checked })}
            />
            <span>Student grievances enabled</span>
          </label>
          <p className="staff-guidance">Turning a module off blocks its student endpoints as well as hiding the public form. Existing records remain stored.</p>
          <button type="submit" className="staff-button staff-button-primary" disabled={busy}>
            {busy ? "Saving…" : "Save module settings"}
          </button>
        </form>
      )}
    </section>
  );
}
