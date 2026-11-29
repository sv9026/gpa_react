import React, { useEffect, useMemo, useState } from "react";
import { apiRequest, downloadFile, viewPdfFile } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

const statuses = [
  ["SUBMITTED", "Submitted"],
  ["RETURNED_BY_CLERK", "Returned by clerk"],
  ["INSTITUTION_APPROVED", "Institution approved"],
  ["INSTITUTION_REJECTED", "Institution rejected"],
  ["DSW_CORRECTION_REQUIRED", "DSW correction required"],
  ["DSW_PROVISIONALLY_ACCEPTED", "Provisionally accepted by DSW"],
  ["DSW_ACCEPTED", "Accepted by DSW"],
];

const statusNames = Object.fromEntries(statuses);

function statusTone(status) {
  if (["INSTITUTION_APPROVED", "DSW_PROVISIONALLY_ACCEPTED", "DSW_ACCEPTED"].includes(status)) return "is-success";
  if (["RETURNED_BY_CLERK", "DSW_CORRECTION_REQUIRED"].includes(status)) return "is-warning";
  if (status === "INSTITUTION_REJECTED") return "is-error";
  return "is-info";
}

function ScholarshipStatusTag({ status }) {
  const { t } = useLanguage();
  return <span className={`staff-state-tag ${statusTone(status)}`}>{t(statusNames[status] || status)}</span>;
}

function queryString(filters, role) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.year) params.set("studyYear", filters.year);
  if (filters.status) params.set("status", filters.status);
  if (role === "PRINCIPAL" && filters.departmentCode) params.set("departmentCode", filters.departmentCode);
  return params.toString();
}

export default function ScholarshipManager({ token, onSessionChange, role }) {
  const { t } = useLanguage();
  const isClerk = role === "CLERK";
  const [applications, setApplications] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [departmentsError, setDepartmentsError] = useState(false);
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const [status, setStatus] = useState("");
  const [departmentCode, setDepartmentCode] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [dswFile, setDswFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [reviewStatus, setReviewStatus] = useState({});
  const [reviewRemarks, setReviewRemarks] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [appliedFilters, setAppliedFilters] = useState({ query: "", year: "", status: "", departmentCode: "" });
  const filters = useMemo(() => ({ query: query.trim(), year, status, departmentCode }), [query, year, status, departmentCode]);
  const hasUnappliedFilters = Object.keys(filters).some((key) => filters[key] !== appliedFilters[key]);

  async function load(nextFilters = appliedFilters) {
    setLoading(true);
    setError("");
    try {
      const path = isClerk ? "/clerk/scholarships" : "/staff/scholarships";
      const params = queryString(nextFilters, role);
      setApplications(await apiRequest(`${path}${params ? `?${params}` : ""}`, { token }));
      setAppliedFilters(nextFilters);
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "Scholarship applications could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    if (role !== "PRINCIPAL") return undefined;
    setDepartmentsError(false);
    const controller = new AbortController();
    apiRequest("/departments", { signal: controller.signal })
      .then(setDepartments)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setDepartments([]);
          setDepartmentsError(true);
        }
      });
    return () => controller.abort();
  }, [token, role]);

  async function submitFilters(event) {
    event.preventDefault();
    load(filters);
  }

  async function exportExcel() {
    setError("");
    try {
      const params = queryString(appliedFilters, role);
      await downloadFile(`/scholarships/export/excel${params ? `?${params}` : ""}`, {
        token,
        filename: `scholarship-applications-${new Date().toISOString().slice(0, 10)}.xlsx`,
      });
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "Excel export failed.");
    }
  }

  async function searchRegistration(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const params = new URLSearchParams({ registrationNumber: registrationNumber.trim() });
      setSearchResult(await apiRequest(`/clerk/scholarships/search?${params}`, { token }));
    } catch (requestError) {
      setSearchResult(null);
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "No application matched this registration number.");
    } finally {
      setBusy(false);
    }
  }

  async function updateDsw(application, nextStatus, reason) {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const result = await apiRequest(`/clerk/scholarships/applications/${application.id}/dsw-outcome`, {
        token,
        method: "PATCH",
        body: { status: nextStatus, remarks: reason },
      });
      setSearchResult(result);
      await load();
      setSuccess(t("DSW status recorded for registration {registration}.").replace("{registration}", result.upRegistrationNumber));
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The DSW status could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function previewDswPdf(event) {
    event.preventDefault();
    if (!dswFile) return;
    setBusy(true);
    setError("");
    setSuccess("");
    setPreview(null);
    const body = new FormData();
    body.append("file", dswFile);
    try {
      const result = await apiRequest("/clerk/scholarships/dsw-pdf/preview", { token, method: "POST", body });
      setPreview(result);
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The DSW PDF could not be previewed.");
    } finally {
      setBusy(false);
    }
  }

  async function applyDswPdf() {
    const decisions = (preview?.outcomes || []).map((outcome) => ({
      applicationId: outcome.applicationId,
      status: outcome.targetStatus,
      reason: outcome.correctionReason || "",
    }));
    if (decisions.length === 0) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const updated = await apiRequest("/clerk/scholarships/dsw-pdf/apply", {
        token,
        method: "POST",
        body: { decisions },
      });
      setSuccess(updated === 1
        ? t("One application status was updated. Previously DSW-accepted applications were not changed.")
        : t("{count} application statuses were updated. Previously DSW-accepted applications were not changed.").replace("{count}", updated));
      setPreview(null);
      setDswFile(null);
      await load();
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The DSW updates could not be applied.");
    } finally {
      setBusy(false);
    }
  }

  async function review(application) {
    const nextStatus = reviewStatus[application.id] || "INSTITUTION_APPROVED";
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(`/clerk/scholarships/applications/${application.id}/review`, {
        token,
        method: "PATCH",
        body: { status: nextStatus, remarks: reviewRemarks[application.id] || "" },
      });
      setSuccess(t("Institutional review saved for {name}.").replace("{name}", application.studentName));
      await load();
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The application review could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function downloadDocument(application) {
    setError("");
    try {
      await downloadFile(`/clerk/scholarships/applications/${application.id}/document`, {
        token,
        filename: `scholarship-${application.rollNumber}.pdf`,
      });
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The application PDF could not be downloaded.");
    }
  }

  async function viewDocument(application) {
    setError("");
    try {
      await viewPdfFile(`/clerk/scholarships/applications/${application.id}/document`, { token });
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The application PDF could not be opened.");
    }
  }

  return (
    <section className="staff-panel scholarship-staff-panel">
      <div className="staff-panel-heading">
        <div><p className="staff-eyebrow">{t(isClerk ? "DEPARTMENT REVIEW" : "STUDENT APPLICATIONS")}</p><h2>{t("Scholarship applications")}</h2></div>
      </div>
      <p className="staff-guidance">{t("Use the search and filters to find applications. Apply filters before exporting; the Excel file includes every matching application available to your role.")}</p>
      <div className="scholarship-actions">
        <button type="button" className="staff-button staff-button-quiet" onClick={exportExcel} disabled={loading || hasUnappliedFilters}>{t("Export filtered Excel")}</button>
        <button type="button" className="staff-button staff-button-quiet" onClick={() => window.print()}>{t("Print / Save PDF")}</button>
      </div>
      <form className="staff-form directory-filters" onSubmit={submitFilters}>
        <label>{t(isClerk ? "Search name, roll, enrollment, or registration number" : "Search name, roll, or enrollment")}<input value={query} maxLength={120} onChange={(event) => setQuery(event.target.value)} /></label>
        <label>{t("Study year")}<select value={year} onChange={(event) => setYear(event.target.value)}><option value="">{t("All years")}</option><option value="1st year">{t("1st year")}</option><option value="2nd year">{t("2nd year")}</option><option value="3rd year">{t("3rd year")}</option><option value="4th year">{t("4th year")}</option><option value="5th year">{t("5th year")}</option></select></label>
        <label>{t("Status")}<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">{t("All statuses")}</option>{statuses.map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></label>
        {role === "PRINCIPAL" && <label>{t("Department")}<select value={departmentCode} onChange={(event) => setDepartmentCode(event.target.value)}><option value="">{t("All departments")}</option>{departments.map((department) => <option key={department.code} value={department.code}>{t(department.name)}</option>)}</select></label>}
        <button className="staff-button staff-button-primary" type="submit" disabled={loading}>{t("Apply filters")}</button>
      </form>
      {departmentsError && <p className="staff-message is-error" role="alert">{t("Department filter options could not be loaded. Search by another field or try again later.")}</p>}
      {hasUnappliedFilters && <p className="staff-message is-warning" role="status">{t("Apply filters before exporting so the file matches the displayed applications.")}</p>}

      {isClerk && (
        <div className="scholarship-clerk-tools">
          <form className="staff-form registration-search" onSubmit={searchRegistration}>
            <label>{t("Find an application by UP scholarship registration number")}
              <span className="inline-form"><input required maxLength={80} value={registrationNumber} onChange={(event) => setRegistrationNumber(event.target.value)} /><button className="staff-button staff-button-primary" disabled={busy}>{t("Search")}</button></span>
            </label>
          </form>
          <form className="staff-form dsw-upload-form" onSubmit={previewDswPdf}>
            <label>{t("DSW / Samaj Kalyan decision PDF")}
              <input type="file" accept=".pdf,application/pdf" required onChange={(event) => setDswFile(event.target.files?.[0] || null)} />
            </label>
            <p className="staff-guidance">{t("Upload a searchable DSW PDF containing registration numbers, student names, and scrutiny reasons. Only records matching both registration number and student name will be marked for correction; all other eligible applications will be provisionally accepted.")}</p>
            <button type="submit" className="staff-button staff-button-quiet" disabled={busy || !dswFile}>{busy ? t("Reading…") : t("Preview matches")}</button>
          </form>
          {searchResult && (
            <div className="table-scroll">
              <table className="staff-data-table scholarship-data-table">
                <thead><tr>
                  <th>{t("Student")}</th><th>{t("Registration")}</th><th>{t("Status / review note")}</th><th>{t("Actions")}</th>
                </tr></thead>
                <tbody><tr>
                  <td>{searchResult.studentName}<small>{t("Roll number")}: {searchResult.rollNumber}</small></td>
                  <td>{searchResult.upRegistrationNumber}</td>
                  <td><ScholarshipStatusTag status={searchResult.status} /><small>{searchResult.reviewRemarks || t("No review note")}</small></td>
                  <td>{searchResult.status === "INSTITUTION_APPROVED"
                    || searchResult.status === "DSW_CORRECTION_REQUIRED"
                    || searchResult.status === "DSW_PROVISIONALLY_ACCEPTED"
                    ? <DswOutcomeControl application={searchResult} busy={busy} onSave={updateDsw} />
                    : t("DSW update unavailable in this status.")}</td>
                </tr></tbody>
              </table>
            </div>
          )}
          {preview && (
            <div className="dsw-preview">
              <h3>{t("Confirm DSW bulk outcome")}</h3>
              <p className="staff-message is-info">{t("{matched} applications match by registration number and student name and will be marked for correction. {provisional} other eligible applications will be provisionally accepted. {accepted} already DSW-accepted applications will remain unchanged.")
                .replace("{matched}", preview.correctionCount)
                .replace("{provisional}", preview.provisionalCount)
                .replace("{accepted}", preview.alreadyAcceptedCount)}</p>
              {preview.outcomes.length > 0 && (
                <div className="table-scroll">
                  <table className="staff-data-table scholarship-data-table">
                    <thead><tr>
                      <th>{t("Student")}</th><th>{t("Registration")}</th><th>{t("Current status")}</th><th>{t("DSW outcome")}</th><th>{t("Correction reason")}</th>
                    </tr></thead>
                    <tbody>{preview.outcomes.map((outcome) => (
                      <tr key={outcome.applicationId}>
                        <td>{outcome.studentName}<small>{t("Roll number")}: {outcome.rollNumber}</small></td>
                        <td>{outcome.registrationNumber}</td>
                        <td><ScholarshipStatusTag status={outcome.currentStatus} /></td>
                        <td><ScholarshipStatusTag status={outcome.targetStatus} /></td>
                        <td>{outcome.correctionReason || "—"}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
              <div className="staff-form-actions">
                <button type="button" className="staff-button staff-button-primary" disabled={busy || preview.outcomes.length === 0} onClick={applyDswPdf}>{t("Confirm and update statuses")}</button>
                <button type="button" className="staff-button staff-button-quiet" disabled={busy} onClick={() => setPreview(null)}>{t("Cancel")}</button>
              </div>
            </div>
          )}
        </div>
      )}

      {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
      {success && <p className="staff-message is-success" role="status">{success}</p>}
      {loading && <p role="status">{t("Loading scholarship applications…")}</p>}
      {!loading && applications.length === 0 && <p>{t("No scholarship applications match these filters.")}</p>}
      {applications.length > 0 && (
        <div className="table-scroll scholarship-print-area">
          <table className="staff-data-table scholarship-data-table">
            <thead><tr>
              <th>{t("Student")}</th><th>{t(isClerk ? "Registration" : "Enrollment")}</th><th>{t("Department / study year")}</th>
              <th>{t("Academic year")}</th><th>{t("Status / review note")}</th>{isClerk && <th>{t("Actions")}</th>}
            </tr></thead>
            <tbody>{applications.map((application) => (
              <tr key={application.id}>
                <td>{application.studentName}<small>{t("Roll number")}: {application.rollNumber} · {t("Enrollment")}: {application.enrollmentNumber || "—"}</small></td>
                <td>{isClerk ? application.upRegistrationNumber : application.enrollmentNumber || "—"}</td>
                <td>{t(application.department || "Department unavailable")}<small>{t(application.yearOfStudy || "Year unavailable")}</small></td>
                <td>{application.academicYear}</td>
                <td><ScholarshipStatusTag status={application.status} />{application.reviewRemarks && <small>{application.reviewRemarks}</small>}</td>
                {isClerk && (
                  <td>
                    <div className="scholarship-table-actions">
                      {application.hasDocument && (
                        <>
                          <button className="staff-button staff-button-quiet" type="button" onClick={() => viewDocument(application)}>{t("View PDF online")}</button>
                          <button className="staff-button staff-button-quiet" type="button" onClick={() => downloadDocument(application)}>{t("Download PDF")}</button>
                        </>
                      )}
                      {application.status === "SUBMITTED" && (
                        <div className="clerk-review-controls">
                          <select aria-label={`Review status for ${application.studentName}`} value={reviewStatus[application.id] || "INSTITUTION_APPROVED"} onChange={(event) => setReviewStatus({ ...reviewStatus, [application.id]: event.target.value })}>
                            <option value="INSTITUTION_APPROVED">{t("Approve institutionally")}</option>
                            <option value="RETURNED_BY_CLERK">{t("Return for correction")}</option>
                            <option value="INSTITUTION_REJECTED">{t("Reject application")}</option>
                          </select>
                          <input aria-label={t("Review remarks for {name}").replace("{name}", application.studentName)} placeholder={t("Reason if returning/rejecting")} maxLength={1000} value={reviewRemarks[application.id] || ""} onChange={(event) => setReviewRemarks({ ...reviewRemarks, [application.id]: event.target.value })} />
                          <button className="staff-button staff-button-primary" type="button" disabled={busy || (reviewStatus[application.id] && reviewStatus[application.id] !== "INSTITUTION_APPROVED" && !reviewRemarks[application.id]?.trim())} onClick={() => review(application)}>{t("Save review")}</button>
                        </div>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function DswOutcomeControl({ application, busy, onSave }) {
  const { t } = useLanguage();
  const [status, setStatus] = useState("DSW_CORRECTION_REQUIRED");
  const [reason, setReason] = useState("");
  return (
    <div className="clerk-review-controls">
      <select aria-label={t("DSW status")} value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="DSW_CORRECTION_REQUIRED">{t("Correction required")}</option>
        <option value="DSW_ACCEPTED">{t("Accepted by DSW")}</option>
      </select>
      {status === "DSW_CORRECTION_REQUIRED" && <input aria-label={t("DSW correction reason")} placeholder={t("Correction reason")} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} />}
      <button className="staff-button staff-button-primary" type="button" disabled={busy || (status === "DSW_CORRECTION_REQUIRED" && !reason.trim())} onClick={() => onSave(application, status, reason)}>{t("Save DSW outcome")}</button>
    </div>
  );
}
