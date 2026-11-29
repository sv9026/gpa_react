import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { uploadPhoto } from "../api/media.js";
import { useLanguage } from "../context/LanguageContext.jsx";

const categoryOptions = [
  ["TEACHING", "Teaching staff"],
  ["NON_TEACHING", "Non-teaching staff"],
  ["OFFICE", "Office staff"],
];

const employmentTypes = [
  ["PERMANENT", "Permanent"],
  ["GUEST", "Guest"],
  ["CONTRACTUAL", "Contractual"],
];

function emptyProfile(category = "TEACHING") {
  return {
    category,
    name: "",
    imageUrl: "",
    designation: "",
    qualification: "",
    department: "",
    appointmentYear: "",
    email: "",
    employmentType: "PERMANENT",
    staffGroup: "",
    joiningDate: "",
  };
}

function profileForm(profile) {
  return {
    ...emptyProfile(profile.category),
    ...profile,
    appointmentYear: profile.appointmentYear || "",
    joiningDate: profile.joiningDate || "",
    imageUrl: profile.imageUrl || "",
    department: profile.department || "",
    email: profile.email || "",
  };
}

export default function StaffDirectoryManager({ token, onSessionChange }) {
  const { t } = useLanguage();
  const [profiles, setProfiles] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState(emptyProfile());
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [departmentError, setDepartmentError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function loadProfiles() {
    setLoading(true);
    setError("");
    try {
      setProfiles(await apiRequest("/admin/staff-profiles", { token }));
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "Staff profiles could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    apiRequest("/admin/staff-profiles", { token })
      .then((result) => { if (active) setProfiles(result); })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.status === 401) onSessionChange(null);
        setError(requestError.message || "Staff profiles could not be loaded.");
      })
      .finally(() => { if (active) setLoading(false); });
    apiRequest("/departments")
      .then((result) => { if (active) setDepartments(result); })
      .catch((requestError) => {
        if (active) setDepartmentError(requestError.message || "Departments could not be loaded.");
      });
    return () => { active = false; };
  }, [token, onSessionChange]);

  function resetForm() {
    setForm(emptyProfile());
    setEditingId(null);
    setError("");
    setSuccess("");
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

  async function saveProfile(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    const body = {
      category: form.category,
      name: form.name,
      imageUrl: form.category === "NON_TEACHING" ? null : form.imageUrl || null,
      designation: ["TEACHING", "OFFICE"].includes(form.category) ? form.designation || null : null,
      qualification: form.category === "TEACHING" ? form.qualification || null : null,
      department: ["TEACHING", "OFFICE"].includes(form.category) ? form.department || null : null,
      appointmentYear: form.category === "TEACHING" && form.appointmentYear ? Number(form.appointmentYear) : null,
      email: ["TEACHING", "OFFICE"].includes(form.category) ? form.email || null : null,
      employmentType: form.category === "TEACHING" ? form.employmentType : null,
      staffGroup: form.category === "NON_TEACHING" ? form.staffGroup || null : null,
      joiningDate: form.category !== "TEACHING" ? form.joiningDate || null : null,
    };
    try {
      await apiRequest(
        editingId ? `/admin/staff-profiles/${editingId}` : "/admin/staff-profiles",
        { token, method: editingId ? "PUT" : "POST", body },
      );
      await loadProfiles();
      setSuccess(t(editingId ? "Staff profile updated." : "Staff profile created."));
      setForm(emptyProfile());
      setEditingId(null);
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The staff profile could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteProfile(profile) {
    if (!window.confirm(t("Delete the staff profile for {name}?").replace("{name}", profile.name))) return;
    setError("");
    setSuccess("");
    try {
      await apiRequest(`/admin/staff-profiles/${profile.id}`, { token, method: "DELETE" });
      if (editingId === profile.id) resetForm();
      await loadProfiles();
      setSuccess(t("Staff profile deleted."));
    } catch (requestError) {
      if (requestError.status === 401) onSessionChange(null);
      setError(requestError.message || "The staff profile could not be deleted.");
    }
  }

  function editProfile(profile) {
    setForm(profileForm(profile));
    setEditingId(profile.id);
    setError("");
    setSuccess("");
  }

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading">
        <div><p className="staff-eyebrow">{t("PUBLIC DIRECTORY")}</p><h2>{t("Staff profiles")}</h2></div>
      </div>
      <p className="staff-guidance">{t("Manage teaching, non-teaching and office staff profiles. Email addresses are kept private and are not shown on the public directory.")}</p>
      {error && <p className="staff-message is-error" role="alert">{t(error)}</p>}
      {success && <p className="staff-message is-success" role="status">{t(success)}</p>}

      <form className="staff-form staff-form-grid staff-profile-form" onSubmit={saveProfile}>
        <label>
          {t("Staff category")}
          <select
            value={form.category}
            onChange={(event) => setForm((current) => ({
              ...emptyProfile(event.target.value),
              name: current.name,
              imageUrl: event.target.value === "NON_TEACHING" ? "" : current.imageUrl,
            }))}
          >
            {categoryOptions.map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
          </select>
        </label>
        <label>{t("Name")}<input required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>

        {form.category !== "NON_TEACHING" && (
          <>
            <label className="staff-field-wide">
              {t("Profile image")}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required={!form.imageUrl}
                disabled={uploading}
                onChange={(event) => { uploadImage(event.target.files?.[0]); event.target.value = ""; }}
              />
            </label>
            {form.imageUrl && <img className="staff-image-preview" src={form.imageUrl} alt={t("Staff profile preview")} />}
          </>
        )}

        {form.category === "TEACHING" && (
          <>
            <label>{t("Designation")}<input required maxLength={120} value={form.designation} onChange={(event) => setForm({ ...form, designation: event.target.value })} /></label>
            <label>{t("Qualification")}<input required maxLength={180} value={form.qualification} onChange={(event) => setForm({ ...form, qualification: event.target.value })} /></label>
            <label>
              {t("Department")}
              <select required value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })}>
                <option value="">{t("Select a department")}</option>
                {departments.map((department) => <option key={department.id} value={department.name}>{t(department.name)}</option>)}
              </select>
            </label>
            <label>{t("Year of appointment")}<input type="number" min="1900" max={new Date().getFullYear() + 1} value={form.appointmentYear} onChange={(event) => setForm({ ...form, appointmentYear: event.target.value })} /></label>
            <label>{t("Email (private)")}<input type="email" required maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
            <label>
              {t("Employment type")}
              <select required value={form.employmentType} onChange={(event) => setForm({ ...form, employmentType: event.target.value })}>
                {employmentTypes.map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
              </select>
            </label>
          </>
        )}

        {form.category === "NON_TEACHING" && (
          <>
            <label>{t("Group")}<input required maxLength={100} value={form.staffGroup} onChange={(event) => setForm({ ...form, staffGroup: event.target.value })} /></label>
            <label>{t("Date of joining")}<input type="date" required value={form.joiningDate} onChange={(event) => setForm({ ...form, joiningDate: event.target.value })} /></label>
          </>
        )}

        {form.category === "OFFICE" && (
          <>
            <label>{t("Designation")}<input required maxLength={120} value={form.designation} onChange={(event) => setForm({ ...form, designation: event.target.value })} /></label>
            <label>
              {t("Department")}
              <select required value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })}>
                <option value="">{t("Select a department")}</option>
                <option value="Accounts">{t("Accounts")}</option>
                <option value="Office">{t("Office")}</option>
              </select>
            </label>
            <label>{t("Email (private)")}<input type="email" required maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
            <label>{t("Date of joining")}<input type="date" required value={form.joiningDate} onChange={(event) => setForm({ ...form, joiningDate: event.target.value })} /></label>
          </>
        )}

        {departmentError && form.category === "TEACHING" && <p className="staff-message is-warning staff-field-wide" role="status">{t(departmentError)}</p>}
        <div className="staff-form-actions staff-field-wide">
          <button type="submit" className="staff-button staff-button-primary" disabled={busy || uploading}>
            {busy ? t("Saving…") : t(editingId ? "Save staff profile" : "Create staff profile")}
          </button>
          {editingId && <button type="button" className="staff-button staff-button-quiet" onClick={resetForm}>{t("Cancel edit")}</button>}
        </div>
      </form>

      <div className="staff-record-list">
        <h3>{t("Current staff profiles")}</h3>
        {loading && <p role="status">{t("Loading staff profiles…")}</p>}
        {!loading && !error && profiles.length === 0 && <p className="staff-guidance">{t("No staff profiles have been added yet.")}</p>}
        {profiles.map((profile) => (
          <article className="staff-record staff-profile-record" key={profile.id}>
            <div className="staff-profile-record-info">
              {profile.imageUrl && <img src={profile.imageUrl} alt="" />}
              <div>
                <strong>{profile.name}</strong>
                <span>{t(categoryOptions.find(([value]) => value === profile.category)?.[1] || profile.category)}{profile.designation ? ` · ${profile.designation}` : ""}</span>
                <small>{profile.email || profile.staffGroup || "—"}{profile.department ? ` · ${t(profile.department)}` : ""}</small>
              </div>
            </div>
            <div className="staff-record-actions">
              <button type="button" className="staff-button staff-button-quiet" onClick={() => editProfile(profile)}>{t("Edit")}</button>
              <button type="button" className="staff-button staff-button-danger" onClick={() => deleteProfile(profile)}>{t("Delete")}</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
