import React, { useState } from "react";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

const promotableYears = ["1st year", "2nd year", "3rd year", "4th year"];

export default function StudentPromotionManager({ token, onSessionChange, onPromotionApplied }) {
  const { t } = useLanguage();
  const [studyYear, setStudyYear] = useState("1st year");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

  function changeStudyYear(event) {
    setStudyYear(event.target.value);
    setPreview(null);
    setSuccess("");
  }

  function changeFile(event) {
    setFile(event.target.files?.[0] || null);
    setPreview(null);
    setSuccess("");
  }

  async function createPreview(event) {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    setError("");
    setSuccess("");
    const body = new FormData();
    body.append("file", file);
    try {
      const params = new URLSearchParams({ studyYear });
      setPreview(await apiRequest(`/hod/students/promotions/preview?${params}`, {
        token,
        method: "POST",
        body,
      }));
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(t(requestError.message || "The promotion list could not be previewed."));
    } finally {
      setBusy(false);
    }
  }

  async function applyPromotions() {
    if (!file || !preview?.eligibleCount) return;
    const confirmation = t("Promote {count} matched students from {year}? Only listed students will advance; all other records stay unchanged.")
      .replace("{count}", preview.eligibleCount)
      .replace("{year}", t(studyYear));
    if (!window.confirm(confirmation)) return;

    setBusy(true);
    setError("");
    setSuccess("");
    const body = new FormData();
    body.append("file", file);
    try {
      const params = new URLSearchParams({ studyYear, confirm: "true" });
      const result = await apiRequest(`/hod/students/promotions/apply?${params}`, {
        token,
        method: "POST",
        body,
      });
      setSuccess(t("Promoted {count} students. Their admission cohort year was kept unchanged.")
        .replace("{count}", result.promoted));
      setPreview(null);
      setFile(null);
      setFileInputKey((key) => key + 1);
      onPromotionApplied();
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(t(requestError.message || "The promotions could not be applied. Preview the list again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading">
        <div>
          <p className="staff-eyebrow">{t("DEPARTMENT STUDENT RECORDS")}</p>
          <h2>{t("Promote students from a passed list")}</h2>
        </div>
      </div>
      <p className="staff-guidance">{t("Select the students' current study year and upload the passed-student list for your department. Only students whose roll number and name match your department's records will be promoted; everyone else stays unchanged for review.")}</p>
      <p className="staff-guidance">{t("Excel files must have ROLL NUMBER and NAME headers. A searchable PDF should list one student per line as roll number followed by full name. Scanned PDFs cannot be read; use Excel instead.")}</p>
      <form className="staff-form staff-form-grid" onSubmit={createPreview}>
        <label>
          {t("Current study year")}
          <select value={studyYear} onChange={changeStudyYear}>
            {promotableYears.map((year) => <option key={year} value={year}>{t(year)}</option>)}
          </select>
        </label>
        <label className="staff-field-wide">
          {t("Passed-student list (Excel or searchable PDF)")}
          <input
            key={fileInputKey}
            type="file"
            accept=".xls,.xlsx,.pdf,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            required
            onChange={changeFile}
          />
        </label>
        <button type="submit" className="staff-button staff-button-primary" disabled={busy || !file}>
          {busy ? t("Reading promotion list…") : t("Preview students to promote")}
        </button>
      </form>

      {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
      {success && <p className="staff-message is-success" role="status">{success}</p>}

      {preview && (
        <div className="promotion-preview">
          <h3>{t("Review promotion list")}</h3>
          <p className="staff-message is-info">{t("{eligible} of {total} rows are eligible for promotion from {year}. Unmatched rows will not be changed, and {unlisted} students not on the list remain in their current year for review.")
            .replace("{eligible}", preview.eligibleCount)
            .replace("{total}", preview.rowsRead)
            .replace("{unlisted}", preview.studentsNotOnList)
            .replace("{year}", t(preview.studyYear))}</p>
          <div className="table-scroll">
            <table className="staff-data-table">
              <thead>
                <tr>
                  <th>{t("Row")}</th>
                  <th>{t("Roll number")}</th>
                  <th>{t("Name in uploaded list")}</th>
                  <th>{t("Name in student record")}</th>
                  <th>{t("Admission year / cohort")}</th>
                  <th>{t("Review result")}</th>
                </tr>
              </thead>
              <tbody>
                {preview.candidates.map((candidate) => (
                  <tr key={`${candidate.rowNumber}-${candidate.rollNumber}`}>
                    <td>{candidate.rowNumber}</td>
                    <td>{candidate.rollNumber || t("Not recorded")}</td>
                    <td>{candidate.uploadedName || t("Not recorded")}</td>
                    <td>{candidate.storedName || t("No matching student")}</td>
                    <td>{candidate.admissionYear || t("Not recorded")}</td>
                    <td><span className={`staff-state-tag ${candidate.eligible ? "is-success" : "is-warning"}`}>
                      {candidate.eligible
                        ? t("Ready to promote")
                        : t(candidate.reason)
                          .replace("{current}", t(candidate.currentStudyYear || "Not recorded"))
                          .replace("{selected}", t(preview.studyYear))}
                    </span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            className="staff-button staff-button-primary"
            disabled={busy || preview.eligibleCount === 0}
            onClick={applyPromotions}
          >
            {t("Confirm and promote {count} students").replace("{count}", preview.eligibleCount)}
          </button>
        </div>
      )}
    </section>
  );
}
