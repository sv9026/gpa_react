import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

const initialIdentity = {
  rollNumber: "",
  fatherName: "",
  birthDate: "",
  email: "",
  phone: "",
};

export default function GrievancePage() {
  const { t } = useLanguage();
  const [moduleEnabled, setModuleEnabled] = useState(null);
  const [moduleError, setModuleError] = useState("");
  const [identity, setIdentity] = useState(initialIdentity);
  const [challengeId, setChallengeId] = useState("");
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Academic");
  const [description, setDescription] = useState("");
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/public/modules", { signal: controller.signal })
      .then((modules) => setModuleEnabled(modules.grievancesEnabled))
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setModuleError("We couldn't check grievance access. Please try again later.");
        }
      });
    return () => controller.abort();
  }, []);

  async function requestCode(event) {
    event?.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await apiRequest("/grievances/verification", { method: "POST", body: identity });
      setChallengeId(result.challengeId);
      setStep(2);
      setMessage(t(result.message));
    } catch (requestError) {
      setError(t(requestError.message || "We couldn't start email verification. Check your details and try again."));
    } finally {
      setBusy(false);
    }
  }

  async function submitGrievance(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const receipt = await apiRequest("/grievances", {
        method: "POST",
        body: { challengeId, code, title, category, description },
      });
      setMessage(t("Your grievance was submitted. Reference number: {reference}.").replace("{reference}", receipt.referenceNumber));
      setIdentity(initialIdentity);
      setChallengeId("");
      setCode("");
      setTitle("");
      setDescription("");
      setStep(3);
    } catch (requestError) {
      setError(t(requestError.message || "We couldn't submit your grievance. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grievance-page">
      <section className="page-banner">
        <div className="shell">
          <p className="eyebrow eyebrow-light">{t("STUDENT SERVICES")}</p>
          <h1>{t("Submit a grievance")}</h1>
          <p>{t("Your student details are checked against the institute roster. We will send a verification code to your registered email address.")}</p>
        </div>
      </section>
      <section className="shell grievance-content">
        <div className="grievance-card">
          {moduleError && <p role="alert">{t(moduleError)}</p>}
          {moduleEnabled === null && !moduleError && <p role="status">{t("Checking grievance access…")}</p>}
          {moduleEnabled === false && <p role="status">{t("Online grievance submissions are currently closed. Contact the institute office for assistance.")}</p>}
          {moduleEnabled === true && <>
          <p className="grievance-privacy">{t("Your grievance is confidential and visible only to the Principal. Do not include passwords or urgent emergency information.")}</p>
          {step === 1 && (
            <form className="staff-form staff-form-grid" onSubmit={requestCode}>
              <label>{t("Roll number")}<input required maxLength={32} autoComplete="off" value={identity.rollNumber} onChange={(event) => setIdentity({ ...identity, rollNumber: event.target.value })} /></label>
              <label>{t("Father’s name")}<input required maxLength={120} autoComplete="off" value={identity.fatherName} onChange={(event) => setIdentity({ ...identity, fatherName: event.target.value })} /></label>
              <label>{t("Date of birth")}<input required type="date" max={new Date().toISOString().slice(0, 10)} value={identity.birthDate} onChange={(event) => setIdentity({ ...identity, birthDate: event.target.value })} /></label>
              <label>{t("Registered email")}<input required type="email" maxLength={254} autoComplete="email" value={identity.email} onChange={(event) => setIdentity({ ...identity, email: event.target.value })} /></label>
              <label>{t("Phone number")}<input required type="tel" maxLength={32} autoComplete="tel" value={identity.phone} onChange={(event) => setIdentity({ ...identity, phone: event.target.value })} /></label>
              {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
              <button className="staff-button staff-button-primary" type="submit" disabled={busy}>{busy ? t("Checking…") : t("Continue with email verification")}</button>
            </form>
          )}
          {step === 2 && (
            <form className="staff-form staff-form-grid" onSubmit={submitGrievance}>
              <p className="staff-field-wide" role="status">{message}</p>
              <label>{t("Six-digit email code")}<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} /></label>
              <label>{t("Grievance category")}<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="Academic">{t("Academic")}</option><option value="Facilities">{t("Facilities")}</option><option value="Conduct">{t("Conduct")}</option><option value="Administrative">{t("Administrative")}</option><option value="Other">{t("Other")}</option></select></label>
              <label className="staff-field-wide">{t("Subject")}<input required maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} /></label>
              <label className="staff-field-wide">{t("Details")}<textarea required minLength={20} maxLength={5000} rows={7} value={description} onChange={(event) => setDescription(event.target.value)} /></label>
              {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
              <div className="staff-form-actions">
                <button className="staff-button staff-button-primary" type="submit" disabled={busy || code.length !== 6}>{busy ? t("Submitting…") : t("Submit confidential grievance")}</button>
                <button className="staff-button staff-button-quiet" type="button" disabled={busy} onClick={requestCode}>{t("Resend verification code")}</button>
              </div>
            </form>
          )}
          {step === 3 && <p className="staff-message is-success" role="status">{message}</p>}
          </>}
        </div>
      </section>
    </main>
  );
}
