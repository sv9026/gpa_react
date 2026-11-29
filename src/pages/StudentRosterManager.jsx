import React, { useState } from "react";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function StudentRosterManager({ token, onSessionChange, onRosterImported }) {
  const { t } = useLanguage();
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function submit(event) {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    setError("");
    setResult(null);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const importResult = await apiRequest("/hod/students/import", { token, method: "POST", body: formData });
      setResult(importResult);
      onRosterImported();
      setFile(null);
      event.target.reset();
    } catch (requestError) {
      if (requestError.status === 401) {
        onSessionChange(null);
        setError("Your session expired. Please sign in again.");
      } else {
        setError(t(requestError.message || "The student roster could not be imported."));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading"><div><p className="staff-eyebrow">{t("DEPARTMENT STUDENT RECORDS")}</p><h2>{t("Import department roster")}</h2></div></div>
      <p className="staff-guidance">{t("Only an active HOD can add or update records for their assigned department. Existing students are matched by enrollment number or roll number; the Principal can search and export records but cannot edit the roster.")}</p>
      <p className="staff-guidance">{t("Upload a CSV or Excel workbook. The first worksheet is read; column order does not matter, and additional columns are ignored.")}</p>
      <div className="roster-upload-guidance">
        <h3>{t("Required columns")}</h3>
        <p>{t("NAME, ENROLLMENT, DOB, EMAIL and PHONE. The common spelling ENROLLMNENT is also accepted for ENROLLMENT.")}</p>
        <h3>{t("Optional columns we can match")}</h3>
        <p>{t("BRANCH, ROLL NUMBER (or RF), ADMISSION NUMBER, ADMISSION YEAR, FATHER NAME, YEAR OF STUDY, SOCIAL CATEGORY and MINORITY.")}</p>
        <ul>
          <li>{t("If provided, BRANCH must match the department assigned to your account. The department is recorded from your account.")}</li>
          <li>{t("ADMISSION YEAR is the student's original cohort year (for example, 2020). It stays the same when the student is promoted; leave it blank only if the year is unknown.")}</li>
          <li>{t("To add admission years to existing records, have your HOD re-upload the roster with ADMISSION YEAR filled in. Existing records are matched and updated, not duplicated.")}</li>
          <li>{t("SOCIAL CATEGORY accepts GEN and GENERAL as the same category, as well as OBC, SC and ST.")}</li>
          <li>{t("FATHER NAME is optional for import, but required to verify a student's identity when they submit a grievance.")}</li>
          <li>{t("A first-year student waiting for a roll number can be imported without one. They can sign in after a roll number is added.")}</li>
          <li>{t("Excel dates and dates written as YYYY-MM-DD, D/M/YYYY, D-M-YYYY or D.M.YYYY are accepted.")}</li>
          <li>{t("Save enrollment numbers as text in Excel to preserve leading zeroes.")}</li>
        </ul>
      </div>
      <p className="staff-guidance">{t("Each upload can contain up to 5,000 student rows and must be no larger than 2 MB.")} <a href="/students-template.csv" download>{t("Download CSV template")}</a></p>
      <form className="staff-form staff-form-grid" onSubmit={submit}>
        <label className="staff-field-wide">{t("Choose a CSV or Excel roster file")}<input type="file" accept=".csv,.xls,.xlsx,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required onChange={(event) => setFile(event.target.files?.[0] || null)} /></label>
        {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
        {result && <p className="staff-message is-success" role="status">{t("Roster saved: {imported} new records, {updated} updated records, and roll numbers recorded for {rollNumbersRecorded} students.").replace("{imported}", result.imported).replace("{updated}", result.updated).replace("{rollNumbersRecorded}", result.rollNumbersRecorded)}</p>}
        <button type="submit" className="staff-button staff-button-primary" disabled={busy || !file}>{busy ? t("Importing…") : t("Import department roster")}</button>
      </form>
    </section>
  );
}
