import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { uploadPhoto } from "../api/media.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useSiteContent } from "../context/SiteContentContext.jsx";

const blankForm = {
  institutionName: "",
  principalName: "",
  principalTitle: "",
  principalMessage: "",
  principalPhotoUrl: "",
  logoImageUrl: "",
  heroImageUrl: "",
  heroImageAlt: "",
  aictePermanentId: "",
  bteupInstituteCode: "",
  officeEmail: "",
  officePhone: "",
  officeHours: "",
  addressLines: "",
  googleMapsEmbedUrl: "",
  googleMapsUrl: "",
  gallery: [],
  socialLinks: [],
  quickLinks: [],
};

export default function SiteContentManager({ token, onSessionChange }) {
  const { t } = useLanguage();
  const { content, error: contentError, loading, refresh } = useSiteContent();
  const [form, setForm] = useState(blankForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState("");

  useEffect(() => {
    if (!content) return;
    setForm({
      institutionName: content.institutionName || "",
      principalName: content.principalName,
      principalTitle: content.principalTitle,
      principalMessage: content.principalMessage,
      principalPhotoUrl: content.principalPhotoUrl || "",
      logoImageUrl: content.logoImageUrl || "",
      heroImageUrl: content.heroImageUrl,
      heroImageAlt: content.heroImageAlt,
      aictePermanentId: content.aictePermanentId || "",
      bteupInstituteCode: content.bteupInstituteCode || "",
      officeEmail: content.officeEmail || "",
      officePhone: content.officePhone || "",
      officeHours: content.officeHours || "",
      addressLines: (content.addressLines || []).join("\n"),
      googleMapsEmbedUrl: content.googleMapsEmbedUrl || "",
      googleMapsUrl: content.googleMapsUrl || "",
      gallery: content.gallery.map((image) => ({
        uiId: crypto.randomUUID(),
        imageUrl: image.imageUrl,
        altText: image.altText,
        caption: image.caption,
      })),
      socialLinks: (content.socialLinks || []).map((link) => ({
        uiId: crypto.randomUUID(),
        label: link.label,
        url: link.url,
      })),
      quickLinks: (content.quickLinks || []).map((link) => ({
        uiId: crypto.randomUUID(),
        label: link.label,
        hindiLabel: link.hindiLabel || "",
        url: link.url,
        logoUrl: link.logoUrl || "",
      })),
    });
  }, [content]);

  async function upload(field, file, onUploaded) {
    if (!file) return;
    setError("");
    setSuccess("");
    setUploading(field || "gallery photo");
    try {
      const uploaded = await uploadPhoto(token, file);
      if (field) setForm((current) => ({ ...current, [field]: uploaded.url }));
      if (onUploaded) onUploaded(uploaded.url);
      setSuccess("Photo converted to WebP and uploaded.");
    } catch (requestError) {
      if (requestError.status === 401) {
        onSessionChange(null);
        setError("Your session expired. Please sign in again.");
      } else {
        setError(requestError.message || "Photo upload failed.");
      }
    } finally {
      setUploading("");
    }
  }

  function updateGallery(index, key, value) {
    setForm((current) => ({
      ...current,
      gallery: current.gallery.map((image, imageIndex) =>
        imageIndex === index ? { ...image, [key]: value } : image),
    }));
  }

  function updateGalleryById(uiId, key, value) {
    setForm((current) => ({
      ...current,
      gallery: current.gallery.map((image) =>
        image.uiId === uiId ? { ...image, [key]: value } : image),
    }));
  }

  function addGalleryImage() {
    setForm((current) => ({
      ...current,
      gallery: [...current.gallery, { uiId: crypto.randomUUID(), imageUrl: "", altText: "", caption: "" }],
    }));
  }

  function removeGalleryImage(index) {
    setForm((current) => ({
      ...current,
      gallery: current.gallery.filter((_, imageIndex) => imageIndex !== index),
    }));
  }

  function addSocialLink() {
    setForm((current) => ({
      ...current,
      socialLinks: [...current.socialLinks, { uiId: crypto.randomUUID(), label: "", url: "" }],
    }));
  }

  function updateSocialLink(uiId, key, value) {
    setForm((current) => ({
      ...current,
      socialLinks: current.socialLinks.map((link) => link.uiId === uiId ? { ...link, [key]: value } : link),
    }));
  }

  function removeSocialLink(uiId) {
    setForm((current) => ({
      ...current,
      socialLinks: current.socialLinks.filter((link) => link.uiId !== uiId),
    }));
  }

  function addQuickLink() {
    setForm((current) => ({
      ...current,
      quickLinks: [...current.quickLinks, { uiId: crypto.randomUUID(), label: "", hindiLabel: "", url: "", logoUrl: "" }],
    }));
  }

  function updateQuickLink(uiId, key, value) {
    setForm((current) => ({
      ...current,
      quickLinks: current.quickLinks.map((link) => link.uiId === uiId ? { ...link, [key]: value } : link),
    }));
  }

  function removeQuickLink(uiId) {
    setForm((current) => ({
      ...current,
      quickLinks: current.quickLinks.filter((link) => link.uiId !== uiId),
    }));
  }

  async function save(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const body = {
        ...form,
        principalPhotoUrl: form.principalPhotoUrl || null,
        logoImageUrl: form.logoImageUrl || null,
        addressLines: form.addressLines.split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
        gallery: form.gallery.map(({ imageUrl, altText, caption }) => ({ imageUrl, altText, caption })),
        socialLinks: form.socialLinks.map(({ label, url }) => ({ label, url })),
        quickLinks: form.quickLinks.map(({ label, hindiLabel, url, logoUrl }) => ({ label, hindiLabel, url, logoUrl })),
      };
      await apiRequest("/admin/site-content", { token, method: "PUT", body });
      await refresh();
      setSuccess("Public website content saved.");
    } catch (requestError) {
      if (requestError.status === 401) {
        onSessionChange(null);
        setError("Your session expired. Please sign in again.");
      } else {
        setError(requestError.message || "Website content could not be saved.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading">
        <div><p className="staff-eyebrow">PUBLIC WEBSITE</p><h2>Institute name, official IDs, contact details, links, media and social content</h2></div>
      </div>
      {loading && !content && <p role="status">{t("Loading website content…")}</p>}
      {contentError && <p className="staff-message is-error" role="alert">{t("Website content could not be loaded. Existing content remains visible where available. Please try again later.")}</p>}
      {content && (
        <form className="staff-form staff-form-grid" onSubmit={save}>
          <div className="staff-field-wide staff-gallery-editor">
            <div className="staff-panel-heading"><h3>Institute identity and contact</h3></div>
            <div className="staff-form-grid">
              <label>Institution name<input required maxLength={180} value={form.institutionName} onChange={(event) => setForm({ ...form, institutionName: event.target.value })} /></label>
              <label>AICTE Permanent ID<input maxLength={100} value={form.aictePermanentId} onChange={(event) => setForm({ ...form, aictePermanentId: event.target.value })} /></label>
              <label>BTEUP Institute Code<input maxLength={100} value={form.bteupInstituteCode} onChange={(event) => setForm({ ...form, bteupInstituteCode: event.target.value })} /></label>
              <label>Official office email<input type="email" maxLength={254} value={form.officeEmail} onChange={(event) => setForm({ ...form, officeEmail: event.target.value })} /></label>
              <label>Office phone<input maxLength={80} value={form.officePhone} onChange={(event) => setForm({ ...form, officePhone: event.target.value })} /></label>
              <label>Office hours<input maxLength={180} value={form.officeHours} onChange={(event) => setForm({ ...form, officeHours: event.target.value })} /></label>
              <label className="staff-field-wide">Official address (one line per row)<textarea maxLength={900} rows={3} value={form.addressLines} onChange={(event) => setForm({ ...form, addressLines: event.target.value })} /></label>
              <label className="staff-field-wide">Google Maps embed URL<input type="url" maxLength={2048} value={form.googleMapsEmbedUrl} onChange={(event) => setForm({ ...form, googleMapsEmbedUrl: event.target.value })} /></label>
              <label className="staff-field-wide">Google Maps link<input type="url" maxLength={2048} value={form.googleMapsUrl} onChange={(event) => setForm({ ...form, googleMapsUrl: event.target.value })} /></label>
            </div>
          </div>
          <label>Principal name<input required maxLength={120} value={form.principalName} onChange={(event) => setForm({ ...form, principalName: event.target.value })} /></label>
          <label>Principal title<input required maxLength={180} value={form.principalTitle} onChange={(event) => setForm({ ...form, principalTitle: event.target.value })} /></label>
          <label className="staff-field-wide">Principal message<textarea required maxLength={5000} rows={5} value={form.principalMessage} onChange={(event) => setForm({ ...form, principalMessage: event.target.value })} /></label>
          <label className="staff-field-wide">Principal photo URL<input type="text" maxLength={2048} placeholder="Upload a photo or enter an HTTPS URL" value={form.principalPhotoUrl} onChange={(event) => setForm({ ...form, principalPhotoUrl: event.target.value })} /></label>
          <label className="staff-field-wide">Upload principal photo<input type="file" accept="image/jpeg,image/png,image/webp" disabled={Boolean(uploading)} onChange={(event) => { upload("principalPhotoUrl", event.target.files?.[0]); event.target.value = ""; }} /></label>
          {form.principalPhotoUrl && <img className="staff-image-preview" src={form.principalPhotoUrl} alt="Principal photo preview" />}

          <label className="staff-field-wide">College logo URL<input type="text" maxLength={2048} placeholder="Upload a logo or enter an HTTPS URL" value={form.logoImageUrl} onChange={(event) => setForm({ ...form, logoImageUrl: event.target.value })} /></label>
          <label className="staff-field-wide">Upload college logo<input type="file" accept="image/jpeg,image/png,image/webp" disabled={Boolean(uploading)} onChange={(event) => { upload("logoImageUrl", event.target.files?.[0]); event.target.value = ""; }} /></label>
          {form.logoImageUrl && <img className="staff-image-preview staff-logo-preview" src={form.logoImageUrl} alt="College logo preview" />}

          <div className="staff-field-wide staff-gallery-editor">
            <div className="staff-panel-heading"><h3>Footer social links</h3><button type="button" className="staff-button staff-button-quiet" onClick={addSocialLink} disabled={form.socialLinks.length >= 8}>Add social link</button></div>
            {form.socialLinks.map((link) => (
              <div className="staff-social-row" key={link.uiId}>
                <label>Platform or label<input required maxLength={60} value={link.label} onChange={(event) => updateSocialLink(link.uiId, "label", event.target.value)} /></label>
                <label>HTTPS URL<input required type="url" maxLength={2048} placeholder="https://…" value={link.url} onChange={(event) => updateSocialLink(link.uiId, "url", event.target.value)} /></label>
                <button type="button" className="staff-button staff-button-danger" onClick={() => removeSocialLink(link.uiId)}>Remove</button>
              </div>
            ))}
          </div>

          <div className="staff-field-wide staff-gallery-editor">
            <div className="staff-panel-heading"><h3>Homepage quick links</h3><button type="button" className="staff-button staff-button-quiet" onClick={addQuickLink} disabled={form.quickLinks.length >= 20}>Add quick link</button></div>
            {form.quickLinks.map((link) => (
              <div className="staff-social-row quick-link-admin-row" key={link.uiId}>
                <label>English label<input required maxLength={120} value={link.label} onChange={(event) => updateQuickLink(link.uiId, "label", event.target.value)} /></label>
                <label>Hindi label<input maxLength={120} value={link.hindiLabel} onChange={(event) => updateQuickLink(link.uiId, "hindiLabel", event.target.value)} /></label>
                <label>HTTPS URL<input required type="url" maxLength={2048} placeholder="https://…" value={link.url} onChange={(event) => updateQuickLink(link.uiId, "url", event.target.value)} /></label>
                <label>Logo image URL (optional)<input type="text" maxLength={2048} placeholder="https://… or /api/media/…" value={link.logoUrl || ""} onChange={(event) => updateQuickLink(link.uiId, "logoUrl", event.target.value)} /></label>
                <button type="button" className="staff-button staff-button-danger" onClick={() => removeQuickLink(link.uiId)}>Remove</button>
              </div>
            ))}
          </div>

          <label className="staff-field-wide">Homepage hero image URL<input required type="text" maxLength={2048} placeholder="Upload a photo or enter an HTTPS URL" value={form.heroImageUrl} onChange={(event) => setForm({ ...form, heroImageUrl: event.target.value })} /></label>
          <label className="staff-field-wide">Upload homepage hero photo<input type="file" accept="image/jpeg,image/png,image/webp" disabled={Boolean(uploading)} onChange={(event) => { upload("heroImageUrl", event.target.files?.[0]); event.target.value = ""; }} /></label>
          <label className="staff-field-wide">Hero image description<input required maxLength={300} value={form.heroImageAlt} onChange={(event) => setForm({ ...form, heroImageAlt: event.target.value })} /></label>

          <div className="staff-field-wide staff-gallery-editor">
            <div className="staff-panel-heading"><h3>Gallery photos</h3><button type="button" className="staff-button staff-button-quiet" onClick={addGalleryImage} disabled={form.gallery.length >= 12}>Add photo</button></div>
            {form.gallery.map((image, index) => (
              <div className="staff-gallery-row" key={image.uiId}>
                <label>Image URL<input type="text" maxLength={2048} required value={image.imageUrl} onChange={(event) => updateGallery(index, "imageUrl", event.target.value)} /></label>
                <label>Upload photo<input type="file" accept="image/jpeg,image/png,image/webp" disabled={Boolean(uploading)} onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) upload(null, file, (url) => updateGalleryById(image.uiId, "imageUrl", url));
                  event.target.value = "";
                }} /></label>
                <label>Alt text<input required maxLength={300} value={image.altText} onChange={(event) => updateGallery(index, "altText", event.target.value)} /></label>
                <label>Caption<input required maxLength={180} value={image.caption} onChange={(event) => updateGallery(index, "caption", event.target.value)} /></label>
                <button type="button" className="staff-button staff-button-danger" onClick={() => removeGalleryImage(index)}>Remove photo</button>
              </div>
            ))}
          </div>
          {uploading && <p role="status">Converting and uploading {uploading.replace("Url", "").replace("-", " ")}…</p>}
          {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
          {success && <p className="staff-message is-success" role="status">{t(success)}</p>}
          <button type="submit" className="staff-button staff-button-primary" disabled={busy || Boolean(uploading)}>{busy ? "Saving…" : "Save website content"}</button>
        </form>
      )}
    </section>
  );
}
