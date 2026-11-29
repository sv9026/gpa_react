import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { uploadPhoto } from "../api/media.js";
import { useLanguage } from "../context/LanguageContext.jsx";

const endpoint = "/tpo/training-placement/members";

function emptyForm(memberType = "FACULTY") {
  return {
    memberType,
    name: "",
    imageUrl: "",
    designation: "",
    contactNumber: "",
    year: "",
    branch: "",
  };
}

function sortMembers(members) {
  return [...members].sort((first, second) => (
    first.memberType.localeCompare(second.memberType) || first.name.localeCompare(second.name)
  ));
}

export default function TrainingPlacementManager({ token, onSessionChange }) {
  const { t } = useLanguage();
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest(endpoint, { token })
      .then((result) => { if (active) setMembers(result); })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.status === 401) onSessionChange(null);
        setError(requestError.message || "Training and placement profiles could not be loaded.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, onSessionChange]);

  function startNew(memberType) {
    setForm(emptyForm(memberType));
    setEditingId(null);
    setFormOpen(true);
    setError("");
    setSuccess("");
  }

  function editMember(member) {
    setForm({ ...emptyForm(member.memberType), ...member });
    setEditingId(member.id);
    setFormOpen(true);
    setError("");
    setSuccess("");
  }

  function cancelEdit() {
    setForm(emptyForm());
    setEditingId(null);
    setFormOpen(false);
    setError("");
  }

  async function uploadImage(file) {
    if (!file) return;
    setError("");
    setSuccess("");
    setUploading(true);
    try {
      const uploaded = await uploadPhoto(token, file);
      setForm((current) => ({ ...current, imageUrl: uploaded.url }));
      setSuccess("Profile image uploaded.");
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The profile image could not be uploaded.");
    } finally {
      setUploading(false);
    }
  }

  async function saveMember(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    const body = {
      memberType: form.memberType,
      name: form.name,
      imageUrl: form.imageUrl,
      designation: form.memberType === "FACULTY" ? form.designation : null,
      contactNumber: form.memberType === "FACULTY" ? form.contactNumber : null,
      year: form.memberType === "STUDENT_COORDINATOR" ? form.year : null,
      branch: form.memberType === "STUDENT_COORDINATOR" ? form.branch : null,
    };
    try {
      const saved = await apiRequest(
        editingId ? `${endpoint}/${editingId}` : endpoint,
        { token, method: editingId ? "PUT" : "POST", body },
      );
      setMembers((current) => sortMembers(editingId
        ? current.map((member) => member.id === saved.id ? saved : member)
        : [...current, saved]));
      setSuccess(t(editingId ? "Profile updated." : "Profile created."));
      setForm(emptyForm());
      setEditingId(null);
      setFormOpen(false);
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The profile could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteMember(member) {
    if (!window.confirm(t("Delete this profile?"))) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiRequest(`${endpoint}/${member.id}`, { token, method: "DELETE" });
      setMembers((current) => current.filter((item) => item.id !== member.id));
      if (editingId === member.id) cancelEdit();
      setSuccess(t("Profile deleted."));
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The profile could not be deleted.");
    } finally {
      setBusy(false);
    }
  }

  const groups = [
    { type: "FACULTY", title: "Faculty members", members: members.filter((member) => member.memberType === "FACULTY") },
    { type: "STUDENT_COORDINATOR", title: "Student coordinators", members: members.filter((member) => member.memberType === "STUDENT_COORDINATOR") },
  ];

  return (
    <section className="staff-panel placement-manager">
      <div className="staff-panel-heading">
        <div><p className="staff-eyebrow">{t("TPO MANAGEMENT")}</p><h2>{t("Training and Placement Cell profiles")}</h2></div>
      </div>
      <p className="staff-guidance">{t("Manage the faculty members and student coordinators shown on the public Training and Placement page.")}</p>
      {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
      {success && <p className="staff-message is-success" role="status">{t(success)}</p>}

      {formOpen && (
        <form className="staff-form staff-form-grid placement-profile-form" onSubmit={saveMember}>
          <h3 className="staff-field-wide">
            {t(editingId ? "Edit profile" : form.memberType === "FACULTY" ? "Add faculty member" : "Add student coordinator")}
          </h3>
          <label>{t("Name")}<input required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label className="staff-field-wide">{t("Image URL")}<input required maxLength={2048} value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} /></label>
          <label className="staff-field-wide">
            {t("Upload profile image")}
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(event) => { uploadImage(event.target.files?.[0]); event.target.value = ""; }} />
          </label>
          {form.imageUrl && <img className="staff-image-preview placement-image-preview" src={form.imageUrl} alt={t("Profile image preview")} />}
          {form.memberType === "FACULTY" ? (
            <>
              <label>{t("Designation")}<input required maxLength={120} value={form.designation} onChange={(event) => setForm({ ...form, designation: event.target.value })} /></label>
              <label>{t("Contact number")}<input required type="tel" maxLength={40} value={form.contactNumber} onChange={(event) => setForm({ ...form, contactNumber: event.target.value })} /></label>
            </>
          ) : (
            <>
              <label>{t("Year")}<input required maxLength={60} value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })} /></label>
              <label>{t("Branch")}<input required maxLength={120} value={form.branch} onChange={(event) => setForm({ ...form, branch: event.target.value })} /></label>
            </>
          )}
          <div className="staff-form-actions staff-field-wide">
            <button type="submit" className="staff-button staff-button-primary" disabled={busy || uploading}>
              {busy ? t("Saving…") : t("Save profile")}
            </button>
            <button type="button" className="staff-button staff-button-quiet" onClick={cancelEdit} disabled={busy}>{t("Cancel")}</button>
          </div>
        </form>
      )}

      <div className="placement-manager-groups">
        {groups.map((group) => (
          <section className="placement-manager-group" key={group.type}>
            <div className="placement-manager-group-heading">
              <h3>{t(group.title)}</h3>
              <button type="button" className="staff-button staff-button-quiet" onClick={() => startNew(group.type)}>
                {t(group.type === "FACULTY" ? "Add faculty member" : "Add student coordinator")}
              </button>
            </div>
            {group.members.map((member) => (
              <article className="placement-manager-record" key={member.id}>
                <img src={member.imageUrl} alt="" />
                <div className="placement-manager-record-info">
                  <strong>{member.name}</strong>
                  {member.memberType === "FACULTY" ? (
                    <span>{member.designation} · {member.contactNumber}</span>
                  ) : (
                    <span>{member.year} · {member.branch}</span>
                  )}
                </div>
                <div className="staff-record-actions">
                  <button type="button" className="staff-button staff-button-quiet" onClick={() => editMember(member)} disabled={busy}>{t("Edit")}</button>
                  <button type="button" className="staff-button staff-button-danger" onClick={() => deleteMember(member)} disabled={busy}>{t("Delete")}</button>
                </div>
              </article>
            ))}
          </section>
        ))}
      </div>
      {loading && <p role="status">{t("Loading profiles…")}</p>}
      {!loading && !error && members.length === 0 && <p className="staff-guidance">{t("No Training and Placement Cell profiles have been added yet.")}</p>}
    </section>
  );
}
