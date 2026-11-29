import React, { useCallback, useEffect, useState } from "react";
import { apiRequest, downloadFile, viewPdfFile } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import "./StudentScholarshipPage.css";

const statusLabels = {
  SUBMITTED: "Submitted for institutional verification",
  RETURNED_BY_CLERK: "Returned by the clerk for correction",
  INSTITUTION_APPROVED: "Institutionally verified; awaiting DSW decision",
  INSTITUTION_REJECTED: "Rejected during institutional verification",
  DSW_CORRECTION_REQUIRED: "DSW correction required",
  DSW_PROVISIONALLY_ACCEPTED: "Provisionally accepted by DSW",
  DSW_ACCEPTED: "Accepted by DSW",
};
const STUDENT_SESSION_KEY = "gp-student-scholarship-token";

function Profile({ profile }) {
  const { t } = useLanguage();
  const rows = [
    [t("Full name"), profile.fullName],
    [t("Roll number"), profile.rollNumber],
    [t("Enrollment number"), profile.enrollmentNumber],
    [t("Admission number"), profile.admissionNumber || t("Not recorded")],
    [t("Father's name"), profile.fatherName],
    [t("Date of birth"), profile.birthDate],
    [t("Email"), profile.email],
    [t("Phone"), profile.phone],
    [t("Department"), profile.department || t("Not assigned")],
    [t("Study year"), profile.yearOfStudy || t("Not recorded")],
    [t("Social category"), profile.socialCategory || t("Not recorded")],
    [t("Minority status"), profile.minority == null ? t("Not recorded") : profile.minority ? t("Yes") : t("No")],
  ];
  return (
    <dl className="scholarship-profile-grid">
      {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}

export default function StudentScholarshipPage() {
  const { t } = useLanguage();
  const [modules, setModules] = useState(null);
  const [moduleError, setModuleError] = useState("");
  const [token, setToken] = useState(() => window.sessionStorage.getItem(STUDENT_SESSION_KEY) || "");
  const [dashboardLoading, setDashboardLoading] = useState(
    () => Boolean(window.sessionStorage.getItem(STUDENT_SESSION_KEY)),
  );
  const [dashboardAttempt, setDashboardAttempt] = useState(0);
  const [dashboard, setDashboard] = useState(null);
  const [rollNumber, setRollNumber] = useState("");
  const [enrollmentNumber, setEnrollmentNumber] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [applicationType, setApplicationType] = useState("FRESH");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [otr, setOtr] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/public/modules", { signal: controller.signal })
      .then(setModules)
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setModuleError("Scholarship access could not be checked. Please try again later.");
        }
      });
    return () => controller.abort();
  }, []);

  const loadDashboard = useCallback(async (accessToken) => {
    const result = await apiRequest("/student/scholarships/dashboard", { token: accessToken });
    setDashboard(result);
    if (result.application) {
      setApplicationType(result.application.applicationType);
      setRegistrationNumber(result.application.upRegistrationNumber || "");
      setOtr(result.application.otr || "");
    }
  }, []);

  useEffect(() => {
    if (!token) {
      setDashboardLoading(false);
      return undefined;
    }

    let active = true;
    setDashboardLoading(true);
    loadDashboard(token)
      .then(() => {
        if (active) setError("");
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.status === 401) {
          window.sessionStorage.removeItem(STUDENT_SESSION_KEY);
          setToken("");
          setDashboard(null);
        }
        setError(requestError.message || "Your student profile could not be loaded. Please try again.");
      })
      .finally(() => {
        if (active) setDashboardLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, dashboardAttempt, loadDashboard]);

  async function login(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest("/student/auth/login", {
        method: "POST",
        body: { rollNumber, enrollmentNumber, birthDate },
      });
      window.sessionStorage.setItem(STUDENT_SESSION_KEY, result.accessToken);
      setDashboardLoading(true);
      setToken(result.accessToken);
    } catch (requestError) {
      window.sessionStorage.removeItem(STUDENT_SESSION_KEY);
      setDashboardLoading(false);
      setToken("");
      setDashboard(null);
      setError(t(requestError.message || "We couldn't sign you in. Check your details and try again."));
    } finally {
      setBusy(false);
    }
  }

  async function submitApplication(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!file || file.size > 10 * 1024 * 1024 || !file.name.toLowerCase().endsWith(".pdf")) {
      setError(t("Choose a PDF file no larger than 10 MB."));
      return;
    }
    setBusy(true);
    const body = new FormData();
    body.append("applicationType", applicationType);
    body.append("registrationNumber", registrationNumber);
    body.append("otr", otr);
    body.append("document", file);
    try {
      await apiRequest("/student/scholarships/applications", { token, method: "POST", body });
      setFile(null);
      await loadDashboard(token);
      setSuccess(t("Your application was submitted for institutional verification."));
      event.target.reset();
    } catch (requestError) {
      if (requestError.status === 401) {
        window.sessionStorage.removeItem(STUDENT_SESSION_KEY);
        setToken("");
        setDashboard(null);
      }
      setError(t(requestError.message || "The scholarship application could not be submitted. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function downloadDocument() {
    setError("");
    try {
      await downloadFile(
        `/student/scholarships/applications/${dashboard.application.id}/document`,
        { token, filename: "scholarship-application.pdf" },
      );
    } catch (requestError) {
      if (requestError.status === 401) {
        window.sessionStorage.removeItem(STUDENT_SESSION_KEY);
        setToken("");
        setDashboard(null);
      }
      setError(t(requestError.message || "The uploaded PDF could not be downloaded. Please try again."));
    }
  }

  async function viewDocument() {
    setError("");
    try {
      await viewPdfFile(
        `/student/scholarships/applications/${dashboard.application.id}/document`,
        { token },
      );
    } catch (requestError) {
      if (requestError.status === 401) {
        window.sessionStorage.removeItem(STUDENT_SESSION_KEY);
        setToken("");
        setDashboard(null);
      }
      setError(t(requestError.message || "The uploaded PDF could not be opened. Please try again."));
    }
  }

  async function refreshProfile() {
    setError("");
    setDashboardLoading(true);
    try {
      await loadDashboard(token);
    } catch (requestError) {
      if (requestError.status === 401) {
        window.sessionStorage.removeItem(STUDENT_SESSION_KEY);
        setToken("");
        setDashboard(null);
      }
      setError(t(requestError.message || "Your student profile could not be loaded. Please try again."));
    } finally {
      setDashboardLoading(false);
    }
  }

  function signOut() {
    window.sessionStorage.removeItem(STUDENT_SESSION_KEY);
    setDashboardLoading(false);
    setToken("");
    setDashboard(null);
    setError("");
  }

  if (moduleError) {
    return <main className="scholarship-page"><section className="scholarship-card"><h1>{t("Student scholarship portal")}</h1><p role="alert">{t(moduleError)}</p></section></main>;
  }
  if (!modules) {
    return <main className="scholarship-page"><section className="scholarship-card"><p role="status">{t("Checking scholarship access…")}</p></section></main>;
  }
  if (!modules.scholarshipsEnabled) {
    return <main className="scholarship-page"><section className="scholarship-card"><h1>{t("Student scholarship portal")}</h1><p>{t("Scholarship applications are currently closed by the institute.")}</p></section></main>;
  }

  return (
    <main className="scholarship-page">
      <header className="scholarship-heading">
        <p className="staff-eyebrow">{t("STUDENT SERVICES")}</p>
        <h1>{t("Scholarship portal")}</h1>
      </header>
      {!token ? (
        <section className="scholarship-card scholarship-login-card">
          <h2>{t("Student sign in")}</h2>
          <p className="scholarship-login-guidance">{t("Sign in with the roll number, enrollment number and date of birth recorded in the student roster. Repeated failed attempts are temporarily limited. Do not share these details with anyone.")}</p>
          <form className="staff-form" onSubmit={login}>
            <label>{t("Roll number")}<input required maxLength={32} value={rollNumber} onChange={(event) => setRollNumber(event.target.value)} autoComplete="username" /></label>
            <label>{t("Enrollment number")}<input required maxLength={40} value={enrollmentNumber} onChange={(event) => setEnrollmentNumber(event.target.value)} /></label>
            <label>{t("Date of birth")}<input type="date" required value={birthDate} onChange={(event) => setBirthDate(event.target.value)} /></label>
            {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
            <button type="submit" className="staff-button staff-button-primary" disabled={busy}>{busy ? t("Verifying…") : t("Sign in")}</button>
          </form>
        </section>
      ) : dashboardLoading ? (
        <section className="scholarship-card"><p role="status">{t("Loading your student profile…")}</p></section>
      ) : dashboard ? (
        <div className="scholarship-dashboard">
          <section className="scholarship-card">
            <div className="scholarship-card-heading"><div><h2>{t("Your student profile")}</h2><p>{t("Contact the institute office if any roster detail is incorrect.")}</p></div><div><button type="button" className="staff-button staff-button-quiet" onClick={refreshProfile} disabled={dashboardLoading}>{t("Refresh profile")}</button> <button type="button" className="staff-button staff-button-quiet" onClick={signOut}>{t("Sign out")}</button></div></div>
            <Profile profile={dashboard.profile} />
          </section>
          <section className="scholarship-card">
            <div className="scholarship-card-heading"><div><h2>{t("Application status")}</h2><p>{t("Academic year")}: {dashboard.academicYear}</p></div></div>
            {dashboard.application ? (
              <>
                <p className={`scholarship-status status-${dashboard.application.status.toLowerCase()}`}>{t(statusLabels[dashboard.application.status] || dashboard.application.status)}</p>
                <dl className="scholarship-profile-grid scholarship-application-details">
                  <div><dt>{t("UP scholarship registration number")}</dt><dd>{dashboard.application.upRegistrationNumber}</dd></div>
                  <div><dt>{t("OTR")}</dt><dd>{dashboard.application.otr}</dd></div>
                  <div><dt>{t("Application type")}</dt><dd>{t(dashboard.application.applicationType)}</dd></div>
                  {dashboard.application.reviewRemarks && <div className="remarks-row"><dt>{t("Review note")}</dt><dd>{dashboard.application.reviewRemarks}</dd></div>}
                </dl>
                {dashboard.application.hasDocument && (
                  <div className="staff-record-actions">
                    <button type="button" className="staff-button staff-button-quiet" onClick={viewDocument}>{t("View PDF online")}</button>
                    <button type="button" className="staff-button staff-button-quiet" onClick={downloadDocument}>{t("Download uploaded PDF")}</button>
                  </div>
                )}
                <ol className="scholarship-history">
                  {dashboard.application.history.map((item, index) => (
                    <li key={`${item.createdAt}-${index}`}><strong>{t(statusLabels[item.status] || item.status)}</strong><time>{new Date(item.createdAt).toLocaleString()}</time>{item.note && <p>{item.note}</p>}</li>
                  ))}
                </ol>
              </>
            ) : (
              <p>{t("No application has been submitted for this academic year.")}</p>
            )}
          </section>
          {(!dashboard.application
            || dashboard.application.status === "RETURNED_BY_CLERK"
            || dashboard.application.status === "DSW_CORRECTION_REQUIRED") && (
            <section className="scholarship-card">
              <h2>{dashboard.application ? t("Submit corrected documents") : t("Apply for scholarship")}</h2>
              <p>{dashboard.application?.reviewRemarks || t("Submit your scholarship details and supporting PDF for institutional verification.")}</p>
              <form className="staff-form scholarship-application-form" onSubmit={submitApplication}>
                <label>{t("Application type")}
                  <select value={applicationType} onChange={(event) => setApplicationType(event.target.value)}>
                    <option value="FRESH">{t("Fresh")}</option><option value="RENEWAL">{t("Renewal")}</option>
                  </select>
                </label>
                <label>{t("UP scholarship registration number")}<input required maxLength={80} value={registrationNumber} onChange={(event) => setRegistrationNumber(event.target.value)} /></label>
                <label>{t("OTR")}<input required maxLength={80} value={otr} onChange={(event) => setOtr(event.target.value)} /></label>
                <label>{t("Supporting PDF (max 10 MB)")}<input type="file" accept=".pdf,application/pdf" required onChange={(event) => setFile(event.target.files?.[0] || null)} /></label>
                {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
                {success && <p className="staff-message is-success" role="status">{t(success)}</p>}
                <button type="submit" className="staff-button staff-button-primary" disabled={busy || !file}>{busy ? t("Submitting…") : t("Submit for verification")}</button>
              </form>
            </section>
          )}
          {error && !dashboard.application && <p className="staff-message is-error" role="alert">{t(error)}</p>}
        </div>
      ) : (
        <section className="scholarship-card">
          <p className="staff-message is-error" role="alert">{t(error || "Your student profile could not be loaded. Please try again.")}</p>
          <div className="scholarship-card-heading">
            <button type="button" className="staff-button staff-button-primary" onClick={() => setDashboardAttempt((attempt) => attempt + 1)}>{t("Try again")}</button>
            <button type="button" className="staff-button staff-button-quiet" onClick={signOut}>{t("Sign out")}</button>
          </div>
        </section>
      )}
    </main>
  );
}
