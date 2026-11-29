import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { uploadPhoto } from "../api/media.js";
import { useLanguage } from "../context/LanguageContext.jsx";

function makeWarden(warden = {}) {
  return {
    uiId: crypto.randomUUID(),
    title: warden.title || "Warden",
    name: warden.name || "",
    designation: warden.designation || "",
    phone: warden.phone || "",
    email: warden.email || "",
  };
}

const blankHostel = {
  name: "",
  capacity: "",
  wardens: [],
  images: [],
};

function makeImage(image = {}) {
  return { uiId: crypto.randomUUID(), imageUrl: image.imageUrl || "", altText: image.altText || "", caption: image.caption || "" };
}

function makeForm(profile) {
  return {
    ...blankHostel,
    ...profile,
    capacity: profile.capacity ?? "",
    wardens: (profile.wardens || []).map(makeWarden),
    images: (profile.images || []).map(makeImage),
  };
}

export default function HostelManager({ token, onSessionChange }) {
  const { t } = useLanguage();
  const [hostels, setHostels] = useState([]);
  const [form, setForm] = useState(blankHostel);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploadingId, setUploadingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/admin/hostels", { token })
      .then((profiles) => {
        if (!active) return;
        setHostels(profiles);
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.status === 401) onSessionChange(null);
        setError(requestError.message || "Hostel details could not be loaded.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, onSessionChange]);

  function updateImage(uiId, key, value) {
    setForm((current) => ({
      ...current,
      images: current.images.map((image) => image.uiId === uiId ? { ...image, [key]: value } : image),
    }));
  }

  function updateWarden(uiId, key, value) {
    setForm((current) => ({
      ...current,
      wardens: current.wardens.map((warden) => warden.uiId === uiId ? { ...warden, [key]: value } : warden),
    }));
  }

  function addWarden() {
    setForm((current) => ({ ...current, wardens: [...current.wardens, makeWarden()] }));
  }

  function removeWarden(uiId) {
    setForm((current) => ({ ...current, wardens: current.wardens.filter((warden) => warden.uiId !== uiId) }));
  }

  function startNewHostel() {
    setForm({ ...blankHostel, wardens: [makeWarden()] });
    setEditingId(null);
    setFormOpen(true);
    setError("");
    setSuccess("");
  }

  function editHostel(profile) {
    setForm(makeForm(profile));
    setEditingId(profile.id);
    setFormOpen(true);
    setError("");
    setSuccess("");
  }

  async function uploadImage(uiId, file) {
    if (!file) return;
    setError("");
    setSuccess("");
    setUploadingId(uiId);
    try {
      const uploaded = await uploadPhoto(token, file);
      updateImage(uiId, "imageUrl", uploaded.url);
      setSuccess("Hostel photo uploaded.");
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "Hostel photo could not be uploaded.");
    } finally {
      setUploadingId("");
    }
  }

  function addImage() {
    setForm((current) => ({ ...current, images: [...current.images, makeImage()] }));
  }

  function removeImage(uiId) {
    setForm((current) => ({ ...current, images: current.images.filter((image) => image.uiId !== uiId) }));
  }

  async function save(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const body = {
        name: form.name,
        capacity: Number(form.capacity),
        wardens: form.wardens.map(({ uiId, ...warden }) => ({
          ...warden,
          designation: warden.designation || null,
          phone: warden.phone || null,
          email: warden.email || null,
        })),
        images: form.images.map(({ imageUrl, altText, caption }) => ({ imageUrl, altText, caption })),
      };
      const saved = await apiRequest(
        editingId ? `/admin/hostels/${editingId}` : "/admin/hostels",
        { token, method: editingId ? "PUT" : "POST", body },
      );
      setHostels((current) => editingId
        ? current.map((hostel) => hostel.id === saved.id ? saved : hostel)
        : [...current, saved].sort((first, second) => first.id - second.id));
      setForm(blankHostel);
      setEditingId(null);
      setFormOpen(false);
      setSuccess(t(editingId ? "Hostel profile updated." : "Hostel profile added."));
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "Hostel information could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteHostel(profile) {
    const confirmation = t("Delete hostel profile for {name}?").replace("{name}", profile.name);
    if (!window.confirm(confirmation)) return;
    setError("");
    setSuccess("");
    try {
      await apiRequest(`/admin/hostels/${profile.id}`, { token, method: "DELETE" });
      setHostels((current) => current.filter((hostel) => hostel.id !== profile.id));
      if (editingId === profile.id) {
        setForm(blankHostel);
        setEditingId(null);
        setFormOpen(false);
      }
      setSuccess(t("Hostel profile deleted."));
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "Hostel profile could not be deleted.");
    }
  }

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading">
        <div><p className="staff-eyebrow">{t("PUBLIC FACILITIES")}</p><h2>{t("Hostel information")}</h2></div>
      </div>
      <p className="staff-guidance">
        {t("Manage the public hostel capacity, warden contacts and hostel photo gallery. Contact details entered here are displayed on the public Facilities page.")}
      </p>
      {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
      {success && <p className="staff-message is-success" role="status">{t(success)}</p>}
      {loading && <p role="status">{t("Loading hostel information…")}</p>}

      <div className="staff-record-list">
        <div className="staff-panel-heading">
          <h3>{t("Hostel profiles")}</h3>
          <button type="button" className="staff-button staff-button-quiet" onClick={startNewHostel}>{t("Add hostel")}</button>
        </div>
        {!loading && hostels.length === 0 && <p className="staff-guidance">{t("No hostel profiles have been added yet.")}</p>}
        {hostels.map((hostel) => (
          <article className="staff-record" key={hostel.id}>
            <div>
              <strong>{hostel.name}</strong>
              <span>{hostel.capacity} {t("students")} · {hostel.wardens.length} {t("Warden profiles")}</span>
            </div>
            <div className="staff-record-actions">
              <button type="button" className="staff-button staff-button-quiet" onClick={() => editHostel(hostel)}>{t("Edit")}</button>
              <button type="button" className="staff-button staff-button-danger" onClick={() => deleteHostel(hostel)}>{t("Delete")}</button>
            </div>
          </article>
        ))}
      </div>

      {formOpen && (
        <form className="staff-form staff-form-grid" onSubmit={save}>
          <h3 className="staff-field-wide">{t(editingId ? "Edit hostel profile" : "Add hostel profile")}</h3>
          <label>{t("Hostel name")}<input required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label>{t("Capacity (students)")}<input required type="number" min="1" step="1" value={form.capacity} onChange={(event) => setForm({ ...form, capacity: event.target.value })} /></label>

          <div className="staff-field-wide staff-gallery-editor">
            <div className="staff-panel-heading">
              <h3>{t("Warden profiles")}</h3>
              <button type="button" className="staff-button staff-button-quiet" onClick={addWarden} disabled={form.wardens.length >= 12}>
                {t("Add warden profile")}
              </button>
            </div>
            {form.wardens.map((warden) => (
              <div className="staff-gallery-row hostel-gallery-row" key={warden.uiId}>
                <label>{t("Warden title")}<input required maxLength={120} value={warden.title} onChange={(event) => updateWarden(warden.uiId, "title", event.target.value)} /></label>
                <label>{t("Warden name")}<input required maxLength={120} value={warden.name} onChange={(event) => updateWarden(warden.uiId, "name", event.target.value)} /></label>
                <label>{t("Designation")}<input maxLength={120} value={warden.designation} onChange={(event) => updateWarden(warden.uiId, "designation", event.target.value)} /></label>
                <label>{t("Phone")}<input type="tel" maxLength={40} value={warden.phone} onChange={(event) => updateWarden(warden.uiId, "phone", event.target.value)} /></label>
                <label>{t("Email")}<input type="email" maxLength={254} value={warden.email} onChange={(event) => updateWarden(warden.uiId, "email", event.target.value)} /></label>
                <button type="button" className="staff-button staff-button-danger" onClick={() => removeWarden(warden.uiId)} disabled={form.wardens.length <= 1}>{t("Remove warden profile")}</button>
              </div>
            ))}
          </div>

          <div className="staff-field-wide staff-gallery-editor">
            <div className="staff-panel-heading">
              <h3>{t("Hostel photos")}</h3>
              <button type="button" className="staff-button staff-button-quiet" onClick={addImage} disabled={form.images.length >= 12}>
                {t("Add photo")}
              </button>
            </div>
            {form.images.map((image) => (
              <div className="staff-gallery-row hostel-gallery-row" key={image.uiId}>
                <label>{t("Upload photo")}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={Boolean(uploadingId)} onChange={(event) => { uploadImage(image.uiId, event.target.files?.[0]); event.target.value = ""; }} /></label>
                <label>{t("Image URL")}<input type="text" required maxLength={2048} value={image.imageUrl} onChange={(event) => updateImage(image.uiId, "imageUrl", event.target.value)} /></label>
                <label>{t("Alt text")}<input required maxLength={300} value={image.altText} onChange={(event) => updateImage(image.uiId, "altText", event.target.value)} /></label>
                <label>{t("Caption")}<input maxLength={180} value={image.caption} onChange={(event) => updateImage(image.uiId, "caption", event.target.value)} /></label>
                {image.imageUrl && <img className="staff-image-preview hostel-image-preview" src={image.imageUrl} alt={image.altText || t("Hostel photo preview")} />}
                <button type="button" className="staff-button staff-button-danger" onClick={() => removeImage(image.uiId)}>{t("Remove photo")}</button>
              </div>
            ))}
          </div>
          {uploadingId && <p role="status">{t("Converting and uploading hostel photo…")}</p>}
          <button type="submit" className="staff-button staff-button-primary" disabled={busy || Boolean(uploadingId) || form.wardens.length === 0}>
            {busy ? t("Saving…") : t(editingId ? "Save hostel profile" : "Create hostel profile")}
          </button>
          <button type="button" className="staff-button staff-button-quiet" onClick={() => setFormOpen(false)}>{t("Cancel edit")}</button>
        </form>
      )}
    </section>
  );
}
