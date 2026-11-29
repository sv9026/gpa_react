import React, { useEffect, useState } from "react";
import { apiRequest, downloadFile } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

const emptyFilters = { query: "", year: "", admissionYear: "", departmentCode: "" };

function queryString(filters, role) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.year) params.set("year", filters.year);
  if (filters.admissionYear) params.set("admissionYear", filters.admissionYear);
  if (role === "PRINCIPAL" && filters.departmentCode) params.set("departmentCode", filters.departmentCode);
  return params.toString();
}

export default function StudentDirectory({ token, onSessionChange, role }) {
  const { t } = useLanguage();
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const [admissionYear, setAdmissionYear] = useState("");
  const [departmentCode, setDepartmentCode] = useState("");
  const [error, setError] = useState("");
  const [departmentError, setDepartmentError] = useState(false);
  const [historyByStudent, setHistoryByStudent] = useState({});
  const [historyStudentId, setHistoryStudentId] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const filters = { query: query.trim(), year, admissionYear, departmentCode };
  const hasUnappliedFilters = Object.keys(filters).some((key) => filters[key] !== appliedFilters[key]);

  async function load(nextFilters = appliedFilters) {
    setLoading(true);
    setError("");
    try {
      const params = queryString(nextFilters, role);
      const suffix = params ? `?${params}` : "";
      setStudents(await apiRequest(`/staff/students${suffix}`, { token }));
      setAppliedFilters(nextFilters);
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "Student profiles could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    if (role !== "PRINCIPAL") return undefined;
    setDepartmentError(false);
    const controller = new AbortController();
    apiRequest("/departments", { signal: controller.signal })
      .then(setDepartments)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setDepartmentError(true);
      });
    return () => controller.abort();
  }, [token, role]);

  function submit(event) {
    event.preventDefault();
    load(filters);
  }

  async function downloadStudents() {
    setError("");
    setExporting(true);
    try {
      const params = queryString(appliedFilters, role);
      await downloadFile(`/staff/students/export${params ? `?${params}` : ""}`, {
        token,
        filename: `student-directory-${new Date().toISOString().slice(0, 10)}.xlsx`,
      });
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The student list could not be exported.");
    } finally {
      setExporting(false);
    }
  }

  async function togglePromotionHistory(student) {
    if (historyStudentId === student.id) {
      setHistoryStudentId(null);
      return;
    }
    setHistoryStudentId(student.id);
    if (historyByStudent[student.id]) return;
    setHistoryLoading(true);
    setError("");
    try {
      const history = await apiRequest(`/staff/students/${student.id}/promotions`, { token });
      setHistoryByStudent({ ...historyByStudent, [student.id]: history });
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "Student promotion history could not be loaded.");
      setHistoryStudentId(null);
    } finally {
      setHistoryLoading(false);
    }
  }

  return (
    <section className="staff-panel student-directory-panel">
      <div className="staff-panel-heading">
        <div><p className="staff-eyebrow">{t("STUDENT RECORDS")}</p><h2>{t("Student profile search")}</h2></div>
      </div>
      <form className="staff-form directory-filters" onSubmit={submit}>
        <label>
          {t("Search name, roll, enrollment, or admission number")}
          <input value={query} maxLength={120} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <label>
          {t("Study year")}
          <select value={year} onChange={(event) => setYear(event.target.value)}>
            <option value="">{t("All years")}</option>
            <option>1st year</option><option>2nd year</option><option>3rd year</option><option>4th year</option><option>5th year</option>
          </select>
        </label>
        {role === "PRINCIPAL" && (
          <label>
            {t("Admission year / cohort")}
            <input type="number" min="1900" max={new Date().getFullYear() + 1} step="1" value={admissionYear} onChange={(event) => setAdmissionYear(event.target.value)} />
          </label>
        )}
        {role === "PRINCIPAL" && (
          <label>
            {t("Department")}
            <select value={departmentCode} onChange={(event) => setDepartmentCode(event.target.value)}>
              <option value="">{t("All departments")}</option>
              {departments.map((department) => (
                <option key={department.code} value={department.code}>{department.name}</option>
              ))}
            </select>
          </label>
        )}
        <button className="staff-button staff-button-primary" type="submit" disabled={loading}>{t("Search students")}</button>
      </form>
      <p className="staff-guidance">{t("To add admission years to existing records, have your HOD re-upload the roster with ADMISSION YEAR filled in. Existing records are matched and updated, not duplicated.")}</p>
      <div className="scholarship-actions">
        <button type="button" className="staff-button staff-button-quiet" onClick={() => load()} disabled={loading}>
          {loading ? t("Loading…") : t("Refresh all student fields")}
        </button>
        <button type="button" className="staff-button staff-button-quiet" onClick={downloadStudents} disabled={loading || exporting || hasUnappliedFilters || students.length === 0}>
          {exporting ? t("Preparing download…") : t("Download matching students")}
        </button>
        <p className={`staff-message ${hasUnappliedFilters ? "is-warning" : "is-info"}`} role="status">
          {hasUnappliedFilters ? t("Search again to apply filter changes before downloading.") : t("The table and download include every student matching these filters.")}
        </p>
      </div>
      {departmentError && role === "PRINCIPAL" && <p className="staff-message is-warning" role="status">{t("Department filter options could not be loaded. Search by another field or try again later.")}</p>}
      {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
      {loading && <p role="status">{t("Loading student profiles…")}</p>}
      {!loading && !error && students.length === 0 && <p>{t("No student profiles match these filters.")}</p>}
      {students.length > 0 && (
        <div className="table-scroll">
          <table className="staff-data-table student-directory-table">
            <thead><tr>
              <th>{t("Name")}</th><th>{t("Roll / enrollment")}</th><th>{t("Admission no.")}</th><th>{t("Admission year / cohort")}</th>
              <th>{t("Department")}</th><th>{t("Study year")}</th><th>{t("Promotion history")}</th>
            </tr></thead>
            <tbody>{students.map((student) => (
              <React.Fragment key={student.id}>
                <tr>
                  <td>{student.fullName}</td>
                  <td>{student.rollNumber || t("Not recorded")}<small>{student.enrollmentNumber || t("Not recorded")}</small></td>
                  <td>{student.admissionNumber || "—"}</td>
                  <td>{student.admissionYear || t("Not recorded")}</td>
                  <td>{t(student.department || "Not assigned")}</td>
                  <td>{t(student.yearOfStudy || "Not recorded")}</td>
                  <td><button type="button" className="staff-button staff-button-quiet" onClick={() => togglePromotionHistory(student)}>{historyLoading && historyStudentId === student.id ? t("Loading…") : t(historyStudentId === student.id ? "Hide history" : "View history")}</button></td>
                </tr>
                {historyStudentId === student.id && (
                  <tr>
                    <td colSpan="7">
                      {historyByStudent[student.id]?.length
                        ? historyByStudent[student.id].map((entry) => (
                          <p key={entry.id}>
                            {t(entry.fromYear)} → {t(entry.toYear)} · {new Date(entry.promotedAt).toLocaleDateString()} · {entry.promotedBy}
                          </p>
                        ))
                        : historyLoading ? t("Loading promotion history…") : t("No promotion history recorded.")}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
