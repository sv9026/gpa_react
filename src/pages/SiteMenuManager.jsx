import React, { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";

function emptyForm() {
  return { parentId: "", title: "", description: "", attachmentName: "", pdfFile: null, removePdf: false };
}

export default function SiteMenuManager({ token, onSessionChange }) {
  const { t } = useLanguage();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const sections = useMemo(() => items.filter((item) => item.parentId === null), [items]);

  async function loadItems() {
    setLoading(true);
    try {
      setItems(await apiRequest("/site-menu/manage", { token }));
      setError("");
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "Menu items could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, [token]);

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm());
    setError("");
    setSuccess("");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const creating = editingId === null;
      const savedItem = await apiRequest(
        creating ? "/site-menu" : `/site-menu/${editingId}`,
        {
          token,
          method: creating ? "POST" : "PUT",
          body: {
            parentId: form.parentId ? Number(form.parentId) : null,
            title: form.title,
            description: form.description,
          },
        },
      );
      if (form.pdfFile) {
        const upload = new FormData();
        upload.append("file", form.pdfFile);
        try {
          await apiRequest(`/site-menu/${savedItem.id}/attachment`, { token, method: "POST", body: upload });
        } catch (uploadError) {
          setEditingId(savedItem.id);
          await loadItems();
          setError(`Menu item was saved, but its PDF upload failed: ${uploadError.message}`);
          return;
        }
      } else if (form.removePdf && form.attachmentName) {
        await apiRequest(`/site-menu/${savedItem.id}/attachment`, { token, method: "DELETE" });
      }
      resetForm();
      await loadItems();
      setSuccess(creating ? "Menu item created." : "Menu item updated.");
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The menu item could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  function editItem(item) {
    setEditingId(item.id);
    setForm({
      parentId: item.parentId === null ? "" : String(item.parentId),
      title: item.title,
      description: item.description || "",
      attachmentName: item.attachmentName || "",
      pdfFile: null,
      removePdf: false,
    });
    setError("");
    setSuccess("");
  }

  async function deleteItem(item) {
    const prompt = item.parentId === null
      ? `Delete "${item.title}" and all its nested entries?`
      : `Delete "${item.title}"?`;
    if (!window.confirm(prompt)) return;
    setError("");
    setSuccess("");
    try {
      await apiRequest(`/site-menu/${item.id}`, { token, method: "DELETE" });
      setSuccess("Menu item deleted.");
      const deletingEditedItem = editingId === item.id
        || (item.parentId === null && items.some((candidate) => candidate.id === editingId && candidate.parentId === item.id));
      if (deletingEditedItem) resetForm();
      await loadItems();
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The menu item could not be deleted.");
    }
  }

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading">
        <div><p className="staff-eyebrow">{t("PUBLIC NAVIGATION")}</p><h2>{t("Custom menu")}</h2></div>
      </div>
      <p className="staff-guidance">
        {t("Create public menu sections such as NSS, then add nested entries for related information. Descriptions and PDFs are optional; uploaded PDFs are shown inline on the website.")}
      </p>
      <form className="staff-form staff-form-grid" onSubmit={submit}>
        <label>
          {t("Parent section (leave empty to create a section)")}
          <select value={form.parentId} onChange={(event) => setForm({ ...form, parentId: event.target.value })}>
            <option value="">{t("Top-level section")}</option>
            {sections.map((section) => <option value={section.id} key={section.id}>{section.title}</option>)}
          </select>
        </label>
        <label>{t("Menu name")}<input required maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
        <label className="staff-field-wide">{t("Description")}<textarea maxLength={10000} rows={4} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <label className="staff-field-wide">{t("Optional PDF (maximum 10 MB)")}<input type="file" accept=".pdf,application/pdf" onChange={(event) => setForm({ ...form, pdfFile: event.target.files?.[0] || null, removePdf: false })} /></label>
        {form.attachmentName && <p className="staff-field-wide">{t("Current PDF")}: {form.attachmentName}</p>}
        {form.attachmentName && !form.pdfFile && (
          <label className="staff-check">
            <input type="checkbox" checked={form.removePdf} onChange={(event) => setForm({ ...form, removePdf: event.target.checked })} />
            {t("Remove current PDF")}
          </label>
        )}
        <div className="staff-form-actions">
          <button type="submit" className="staff-button staff-button-primary" disabled={busy}>
            {busy ? t("Saving…") : editingId === null ? t("Create menu item") : t("Save changes")}
          </button>
          {editingId !== null && <button type="button" className="staff-button staff-button-quiet" onClick={resetForm}>{t("Cancel edit")}</button>}
        </div>
      </form>
      {(error || success) && <p className={`staff-message ${error ? "is-error" : "is-success"}`} role={error ? "alert" : "status"}>{t(error || success)}</p>}
      <div className="staff-record-list">
        <h3>{t("Current custom menu items")}</h3>
        {loading && <p role="status">{t("Loading menu items…")}</p>}
        {!loading && items.length === 0 && <p className="staff-guidance">{t("No custom menu items have been created yet.")}</p>}
        {items.map((item) => (
          <article className="staff-record" key={item.id}>
            <div>
              <strong>{item.title}</strong>
              <span>{item.parentTitle ? `${t("Nested under")} ${item.parentTitle}` : t("Top-level section")}</span>
              <small>{item.attachmentName ? `${t("PDF")}: ${item.attachmentName}` : t("No PDF attached")}</small>
            </div>
            <div className="staff-record-actions">
              <button type="button" className="staff-button staff-button-quiet" onClick={() => editItem(item)}>{t("Edit")}</button>
              <button type="button" className="staff-button staff-button-danger" onClick={() => deleteItem(item)}>{t("Delete")}</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
