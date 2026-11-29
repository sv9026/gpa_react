import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { uploadPhoto } from "../api/media.js";
import { useLanguage } from "../context/LanguageContext.jsx";

const roleTitles = {
  CHIEF_MINISTER: "Hon'ble Chief Minister of Uttar Pradesh",
  TECHNICAL_EDUCATION_MINISTER: "Hon'ble Minister for Technical Education, Uttar Pradesh",
};

function normalizeProfiles(profiles) {
  return Object.keys(roleTitles).map((role) => {
    const profile = profiles.find((item) => item.role === role);
    return profile || { role, name: "", postTitle: roleTitles[role], imageUrl: "" };
  });
}

export default function LeadershipProfilesManager({ token, onSessionChange }) {
  const { t } = useLanguage();
  const [profiles, setProfiles] = useState(normalizeProfiles([]));
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploadingRole, setUploadingRole] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/admin/leadership-profiles", { token })
      .then((result) => { if (active) setProfiles(normalizeProfiles(result)); })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.status === 401) onSessionChange(null);
        setError(requestError.message || "Leadership profiles could not be loaded.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, onSessionChange]);

  function updateProfile(role, key, value) {
    setProfiles((current) => current.map((profile) => profile.role === role ? { ...profile, [key]: value } : profile));
  }

  async function uploadImage(role, file) {
    if (!file) return;
    setError("");
    setSuccess("");
    setUploadingRole(role);
    try {
      const uploaded = await uploadPhoto(token, file);
      updateProfile(role, "imageUrl", uploaded.url);
      setSuccess("Leadership profile photo uploaded.");
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "Leadership profile photo could not be uploaded.");
    } finally {
      setUploadingRole("");
    }
  }

  async function save(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const saved = await apiRequest("/admin/leadership-profiles", {
        token,
        method: "PUT",
        body: { profiles: profiles.map(({ role, name, postTitle, imageUrl }) => ({ role, name, postTitle, imageUrl })) },
      });
      setProfiles(normalizeProfiles(saved));
      setSuccess("Government leadership profiles saved.");
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "Government leadership profiles could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading">
        <div><p className="staff-eyebrow">{t("PUBLIC HEADER")}</p><h2>{t("Government leadership profiles")}</h2></div>
      </div>
      <p className="staff-guidance">
        {t("Manage the Chief Minister and Technical Education Minister profiles shown beside the Uttar Pradesh Technical Education mark in the website header.")}
      </p>
      {loading && <p role="status">{t("Loading leadership profiles…")}</p>}
      {!loading && (
        <form className="staff-form staff-form-grid" onSubmit={save}>
          {profiles.map((profile) => (
            <section className="leadership-profile-form staff-field-wide" key={profile.role}>
              <h3>{t(roleTitles[profile.role])}</h3>
              <div className="staff-form-grid">
                <label>{t("Name")}<input required maxLength={120} value={profile.name} onChange={(event) => updateProfile(profile.role, "name", event.target.value)} /></label>
                <label>{t("Post")}<input required maxLength={180} value={profile.postTitle} onChange={(event) => updateProfile(profile.role, "postTitle", event.target.value)} /></label>
                <label className="staff-field-wide">{t("Profile image URL")}<input required maxLength={2048} value={profile.imageUrl} onChange={(event) => updateProfile(profile.role, "imageUrl", event.target.value)} /></label>
                <label className="staff-field-wide">{t("Upload profile image")}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={Boolean(uploadingRole)} onChange={(event) => { uploadImage(profile.role, event.target.files?.[0]); event.target.value = ""; }} /></label>
                {profile.imageUrl && <img className="leadership-admin-preview" src={profile.imageUrl} alt={t("Leadership profile preview")} />}
              </div>
            </section>
          ))}
          {uploadingRole && <p role="status">{t("Converting and uploading profile image…")}</p>}
          {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
          {success && <p className="staff-message is-success" role="status">{t(success)}</p>}
          <button type="submit" className="staff-button staff-button-primary" disabled={busy || Boolean(uploadingRole)}>
            {busy ? t("Saving…") : t("Save leadership profiles")}
          </button>
        </form>
      )}
    </section>
  );
}
