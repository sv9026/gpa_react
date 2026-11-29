import React, { useEffect, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import SiteContentManager from "./SiteContentManager.jsx";
import StudentRosterManager from "./StudentRosterManager.jsx";
import StudentPromotionManager from "./StudentPromotionManager.jsx";
import AuditLogManager from "./AuditLogManager.jsx";
import GrievanceManager from "./GrievanceManager.jsx";
import StudentDirectory from "./StudentDirectory.jsx";
import ScholarshipManager from "./ScholarshipManager.jsx";
import PortalModuleManager from "./PortalModuleManager.jsx";
import StaffDirectoryManager from "./StaffDirectoryManager.jsx";
import SiteMenuManager from "./SiteMenuManager.jsx";
import HostelManager from "./HostelManager.jsx";
import LeadershipProfilesManager from "./LeadershipProfilesManager.jsx";
import TrainingPlacementManager from "./TrainingPlacementManager.jsx";
import "./StaffPortal.css";

const roleTitles = {
  SUPER_ADMIN: "Super administrator",
  PRINCIPAL: "Principal",
  ADMIN: "Administrator",
  HOD: "Head of department",
  FACULTY: "Faculty",
  CLERK: "Clerk",
  TPO: "Training and placement officer",
};

function handleRequestError(error, setError, onSessionChange) {
  if (error.status === 401) {
    onSessionChange(null);
    setError("Your session expired. Please sign in again.");
    return;
  }
  setError(error.message || "The request could not be completed.");
}

function Message({ error, success }) {
  const { t } = useLanguage();
  if (!error && !success) return null;
  return (
    <p className={error ? "staff-message is-error" : "staff-message is-success"} role={error ? "alert" : "status"}>
      {t(error || success)}
    </p>
  );
}

export default function StaffPortal({ session, onSessionChange }) {
  const { t } = useLanguage();
  const [directoryRefreshKey, setDirectoryRefreshKey] = useState(0);
  if (!session) {
    return <LoginScreen onSessionChange={onSessionChange} />;
  }

  const { accessToken, account } = session;
  return (
    <main className="staff-portal">
      <header className="staff-header">
        <a className="staff-brand" href="#/">{t("Government Polytechnic")} <span>{t("Staff portal")}</span></a>
        <div className="staff-identity">
        <span>{account.fullName}<small>{t(roleTitles[account.role] || account.role)}</small></span>
        <button type="button" className="staff-button staff-button-quiet" onClick={() => onSessionChange(null)}>{t("Sign out")}</button>
        </div>
      </header>
      <div className="staff-content">
        <div className="staff-intro">
          <p className="staff-eyebrow">{t("SECURE STAFF AREA")}</p>
          <h1>{t("Welcome")}, {account.fullName}</h1>
          <p className="staff-guidance">{t("Signed in as")} {account.email}. {t("Your access is limited to your assigned role.")}</p>
        </div>

        {account.role === "SUPER_ADMIN" && (
          <PrincipalManager token={accessToken} onSessionChange={onSessionChange} />
        )}
        {account.role === "PRINCIPAL" && (
          <>
            <AccountsManager token={accessToken} onSessionChange={onSessionChange} manageAdmins />
            <PortalModuleManager token={accessToken} onSessionChange={onSessionChange} />
            <StudentDirectory key={directoryRefreshKey} token={accessToken} onSessionChange={onSessionChange} role={account.role} />
            <ScholarshipManager token={accessToken} onSessionChange={onSessionChange} role={account.role} />
            <GrievanceManager token={accessToken} onSessionChange={onSessionChange} />
          </>
        )}
        {account.role === "ADMIN" && (
          <>
            <DepartmentManager token={accessToken} onSessionChange={onSessionChange} />
            <AccountsManager token={accessToken} onSessionChange={onSessionChange} />
            <NoticeManager token={accessToken} onSessionChange={onSessionChange} />
            <SiteMenuManager token={accessToken} onSessionChange={onSessionChange} />
            <HostelManager token={accessToken} onSessionChange={onSessionChange} />
            <LeadershipProfilesManager token={accessToken} onSessionChange={onSessionChange} />
            <StaffDirectoryManager token={accessToken} onSessionChange={onSessionChange} />
            <SiteContentManager token={accessToken} onSessionChange={onSessionChange} />
            <AuditLogManager token={accessToken} onSessionChange={onSessionChange} />
          </>
        )}
        {account.role === "CLERK" && (
          <>
            <ScholarshipManager token={accessToken} onSessionChange={onSessionChange} role={account.role} />
            {account.canManageNotices && <NoticeManager token={accessToken} onSessionChange={onSessionChange} />}
          </>
        )}
        {account.role === "HOD" && (
          <>
            <StudentRosterManager
              token={accessToken}
              onSessionChange={onSessionChange}
              onRosterImported={() => setDirectoryRefreshKey((key) => key + 1)}
            />
            <StudentPromotionManager
              token={accessToken}
              onSessionChange={onSessionChange}
              onPromotionApplied={() => setDirectoryRefreshKey((key) => key + 1)}
            />
            <StudentDirectory key={directoryRefreshKey} token={accessToken} onSessionChange={onSessionChange} role={account.role} />
            <ScholarshipManager token={accessToken} onSessionChange={onSessionChange} role={account.role} />
          </>
        )}
        {account.role === "FACULTY" && (
          <ReadOnlyPanel account={account} message="Your account can view published institute notices. Contact an administrator if your account details need to change." />
        )}
        {account.role === "TPO" && (
          <>
            <TrainingPlacementManager token={accessToken} onSessionChange={onSessionChange} />
            <ReadOnlyPanel account={account} message="Your training and placement account is active. Contact an administrator if your account details need to change." />
          </>
        )}
        <PasswordManager token={accessToken} onSessionChange={onSessionChange} />
      </div>
    </main>
  );
}

function LoginScreen({ onSessionChange }) {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const login = await apiRequest("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      const account = await apiRequest("/auth/me", { token: login.accessToken });
      onSessionChange({
        accessToken: login.accessToken,
        expiresAt: login.expiresAt,
        account,
        rememberMe,
      });
    } catch (requestError) {
      setError(requestError.message || "Email or password is incorrect. Check both fields and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="staff-login">
      <a className="staff-back-link" href="#/">← {t("Back to the public website")}</a>
      <section className="staff-login-card">
        <p className="staff-eyebrow">{t("GOVERNMENT POLYTECHNIC · AYODHYA")}</p>
        <h1>{t("Staff sign in")}</h1>
        <p className="staff-guidance">{t("Sign in with the staff account provided by your institute administrator.")}</p>
        <form onSubmit={submit} className="staff-form">
          <label>
            {t("Email")}
            <input
              type="email"
              name="email"
              autoComplete="username"
              maxLength={254}
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            {t("Password")}
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <label className="staff-check">
            <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
            {t("Remember me on this device for up to 6 hours.")}
          </label>
          <Message error={error} />
          <button className="staff-button staff-button-primary" type="submit" disabled={busy}>
            {busy ? t("Signing in…") : t("Sign in")}
          </button>
        </form>
        <p className="staff-security-note">{t("Your session expires after 6 hours. Remember me keeps you signed in after closing the tab; do not use it on a shared device.")}</p>
      </section>
    </main>
  );
}

function ReadOnlyPanel({ account, message }) {
  const { t } = useLanguage();
  return (
    <section className="staff-panel">
      <h2>{t("Account overview")}</h2>
      <dl className="staff-details">
        <div><dt>{t("Name")}</dt><dd>{account.fullName}</dd></div>
        <div><dt>{t("Email")}</dt><dd>{account.email}</dd></div>
        <div><dt>{t("Department")}</dt><dd>{account.departmentName || t("Not assigned")}</dd></div>
      </dl>
      <p className="staff-guidance">{t(message)}</p>
    </section>
  );
}

function PasswordManager({ token, onSessionChange }) {
  const { t } = useLanguage();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiRequest("/auth/change-password", {
        token,
        method: "POST",
        body: { currentPassword, newPassword },
      });
      setCurrentPassword("");
      setNewPassword("");
      setSuccess("Password changed. You will be signed out shortly.");
      window.setTimeout(() => onSessionChange(null), 1800);
    } catch (requestError) {
      handleRequestError(requestError, setError, onSessionChange);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading"><div><p className="staff-eyebrow">{t("ACCOUNT SECURITY")}</p><h2>{t("Change your password")}</h2></div></div>
      <form className="staff-form staff-form-grid" onSubmit={submit}>
        <label>{t("Current password")}<input type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></label>
        <label>{t("New password (at least 12 characters)")}<input type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></label>
        <Message error={error} success={success} />
        <button type="submit" className="staff-button staff-button-primary" disabled={busy || Boolean(success)}>{busy ? t("Updating…") : t("Change password")}</button>
      </form>
    </section>
  );
}

function PrincipalManager({ token, onSessionChange }) {
  const [form, setForm] = useState({ fullName: "", email: "", password: "", active: true });
  const [isNew, setIsNew] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/super-admin/principal", { token })
      .then((principal) => {
        if (!active) return;
        setIsNew(false);
        setForm({ fullName: principal.fullName, email: principal.email, password: "", active: principal.active });
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.status === 404) {
          setIsNew(true);
          setForm({ fullName: "", email: "", password: "", active: true });
        } else {
          handleRequestError(requestError, setError, onSessionChange);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [token, onSessionChange]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const principal = await apiRequest("/super-admin/principal", {
        token,
        method: "PUT",
        body: {
          fullName: form.fullName,
          email: form.email,
          password: form.password || null,
          active: form.active,
        },
      });
      setIsNew(false);
      setForm({ fullName: principal.fullName, email: principal.email, password: "", active: principal.active });
      setSuccess("Principal account saved.");
    } catch (requestError) {
      handleRequestError(requestError, setError, onSessionChange);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading">
        <div><p className="staff-eyebrow">SUPER-ADMIN CONTROL</p><h2>{isNew ? "Create principal account" : "Manage principal account"}</h2></div>
      </div>
      {loading ? <p role="status">Loading principal account…</p> : (
        <form className="staff-form staff-form-grid" onSubmit={submit}>
          <label>Full name<input required maxLength={120} value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} /></label>
          <label>Email<input type="email" required maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
          <label>{isNew ? "Initial password" : "Reset password (optional)"}
            <input type="password" autoComplete="new-password" minLength={12} maxLength={72} required={isNew} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
          </label>
          {!isNew && <label className="staff-check"><input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} /> Account active</label>}
          <Message error={error} success={success} />
          <button type="submit" className="staff-button staff-button-primary" disabled={busy}>{busy ? "Saving…" : "Save principal"}</button>
        </form>
      )}
    </section>
  );
}

function AccountsManager({ token, onSessionChange, manageAdmins = false }) {
  const endpoint = manageAdmins ? "/principal/admins" : "/admin/accounts";
  const [accounts, setAccounts] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState(emptyAccountForm());
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadAccounts() {
    setLoading(true);
    try {
      setAccounts(await apiRequest(endpoint, { token }));
      setError("");
    } catch (requestError) {
      handleRequestError(requestError, setError, onSessionChange);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAccounts(); }, [endpoint, token]);
  useEffect(() => {
    if (manageAdmins) return;
    apiRequest("/departments", { token })
      .then(setDepartments)
      .catch((requestError) => handleRequestError(requestError, setError, onSessionChange));
  }, [manageAdmins, token]);

  function editAccount(account) {
    setEditingId(account.id);
    setForm({
      fullName: account.fullName,
      email: account.email,
      password: "",
      role: account.role,
      departmentId: account.departmentId ? String(account.departmentId) : "",
      active: account.active,
      canManageNotices: account.canManageNotices,
    });
    setError("");
    setSuccess("");
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyAccountForm());
    setError("");
    setSuccess("");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    const body = {
      fullName: form.fullName,
      email: form.email,
      password: form.password || null,
    };
    if (manageAdmins) {
      body.role = "ADMIN";
      if (editingId !== null) {
        body.departmentId = null;
        body.active = form.active;
      }
    } else {
      body.role = form.role;
      body.departmentId = form.role === "HOD" || form.role === "FACULTY" ? Number(form.departmentId) : null;
      body.canManageNotices = form.role === "CLERK" && form.canManageNotices;
      if (editingId !== null) body.active = form.active;
    }
    try {
      await apiRequest(editingId === null ? endpoint : `${endpoint}/${editingId}`, {
        token,
        method: editingId === null ? "POST" : "PUT",
        body,
      });
      resetForm();
      await loadAccounts();
      setSuccess(editingId === null ? "Account created." : "Account updated.");
    } catch (requestError) {
      handleRequestError(requestError, setError, onSessionChange);
    } finally {
      setBusy(false);
    }
  }

  async function deactivate(account) {
    if (!window.confirm(`Deactivate ${account.fullName}'s account?`)) return;
    setError("");
    setSuccess("");
    try {
      await apiRequest(`${endpoint}/${account.id}`, { token, method: "DELETE" });
      setSuccess("Account deactivated.");
      if (editingId === account.id) resetForm();
      await loadAccounts();
    } catch (requestError) {
      handleRequestError(requestError, setError, onSessionChange);
    }
  }

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading">
        <div><p className="staff-eyebrow">{manageAdmins ? "PRINCIPAL ACCESS" : "ADMINISTRATOR ACCESS"}</p><h2>{manageAdmins ? "Admin accounts" : "HOD, faculty and clerk accounts"}</h2></div>
      </div>
      {!manageAdmins && <p className="staff-guidance">Each department can have one active HOD. Clerks are college-wide and are not assigned to a department.</p>}
      <form className="staff-form staff-form-grid" onSubmit={submit}>
        <label>Full name<input required maxLength={120} value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} /></label>
        <label>Email<input type="email" required maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
        {!manageAdmins && (
          <label>Role
            <select value={form.role} disabled={editingId !== null} onChange={(event) => setForm({ ...form, role: event.target.value })}>
              <option value="HOD">HOD</option><option value="FACULTY">Faculty</option><option value="CLERK">Clerk</option><option value="TPO">TPO</option>
            </select>
          </label>
        )}
        {!manageAdmins && (form.role === "HOD" || form.role === "FACULTY") && (
          <label>Department
            <select required value={form.departmentId} onChange={(event) => setForm({ ...form, departmentId: event.target.value })}>
              <option value="">Choose a department</option>
              {departments.map((department) => <option value={department.id} key={department.id}>{department.name}</option>)}
            </select>
          </label>
        )}
        {!manageAdmins && form.role === "CLERK" && (
          <label className="staff-check"><input type="checkbox" checked={form.canManageNotices} onChange={(event) => setForm({ ...form, canManageNotices: event.target.checked })} /> May manage public notices</label>
        )}
        <label>{editingId === null ? "Temporary password" : "Reset password (optional)"}
          <input type="password" autoComplete="new-password" minLength={12} maxLength={72} required={editingId === null} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
        </label>
        {editingId !== null && <label className="staff-check"><input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} /> Account active</label>}
        <div className="staff-form-actions">
          <button type="submit" className="staff-button staff-button-primary" disabled={busy}>{busy ? "Saving…" : editingId === null ? "Create account" : "Save changes"}</button>
          {editingId !== null && <button type="button" className="staff-button staff-button-quiet" onClick={resetForm}>Cancel edit</button>}
        </div>
      </form>
      <Message error={error} success={success} />
      <div className="staff-record-list">
        <h3>Existing accounts</h3>
        {loading && <p role="status">Loading accounts…</p>}
        {!loading && accounts.length === 0 && <p>No accounts have been created yet.</p>}
        {accounts.map((account) => (
          <article className="staff-record" key={account.id}>
            <div><strong>{account.fullName}</strong><span>{account.email}</span><small>{roleTitles[account.role]}{account.departmentName ? ` · ${account.departmentName}` : ""} · {account.active ? "Active" : "Inactive"}{account.role === "CLERK" && account.canManageNotices ? " · Notice manager" : ""}</small></div>
            <div className="staff-record-actions">
              <button type="button" className="staff-button staff-button-quiet" onClick={() => editAccount(account)}>Edit</button>
              {account.active && <button type="button" className="staff-button staff-button-danger" onClick={() => deactivate(account)}>Deactivate</button>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function emptyAccountForm() {
  return { fullName: "", email: "", password: "", role: "HOD", departmentId: "", active: true, canManageNotices: false };
}

function emptyDepartmentForm() {
  return {
    code: "",
    name: "",
    description: "",
    active: true,
    regularSeats: "",
    ewsSeats: "",
    tfwSeats: "",
    lateralEntrySeats: "",
  };
}

function DepartmentManager({ token, onSessionChange }) {
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState(emptyDepartmentForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadDepartments() {
    setLoading(true);
    try {
      setDepartments(await apiRequest("/departments/manage", { token }));
      setError("");
    } catch (requestError) {
      handleRequestError(requestError, setError, onSessionChange);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadDepartments(); }, [token]);

  function resetForm() {
    setEditingId(null);
    setForm(emptyDepartmentForm());
    setError("");
    setSuccess("");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await apiRequest(editingId === null ? "/departments" : `/departments/${editingId}`, {
        token,
        method: editingId === null ? "POST" : "PUT",
        body: form,
      });
      resetForm();
      await loadDepartments();
      setSuccess(editingId === null ? "Department created." : "Department updated.");
    } catch (requestError) {
      handleRequestError(requestError, setError, onSessionChange);
    } finally {
      setBusy(false);
    }
  }

  async function deactivate(department) {
    if (!window.confirm(`Deactivate ${department.name}?`)) return;
    try {
      await apiRequest(`/departments/${department.id}`, { token, method: "DELETE" });
      setSuccess("Department deactivated.");
      await loadDepartments();
    } catch (requestError) {
      handleRequestError(requestError, setError, onSessionChange);
    }
  }

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading"><div><p className="staff-eyebrow">ACADEMIC STRUCTURE</p><h2>Departments</h2></div></div>
      <form className="staff-form staff-form-grid" onSubmit={submit}>
        <label>Department code<input required maxLength={30} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} /></label>
        <label>Name<input required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
        <label className="staff-field-wide">Description<textarea maxLength={1000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <label>Regular sanctioned seats<input type="number" min="0" max="10000" step="1" value={form.regularSeats} onChange={(event) => setForm({ ...form, regularSeats: event.target.value })} /></label>
        <label>EWS seats<input type="number" min="0" max="10000" step="1" value={form.ewsSeats} onChange={(event) => setForm({ ...form, ewsSeats: event.target.value })} /></label>
        <label>TFW seats<input type="number" min="0" max="10000" step="1" value={form.tfwSeats} onChange={(event) => setForm({ ...form, tfwSeats: event.target.value })} /></label>
        <label>Lateral-entry seats<input type="number" min="0" max="10000" step="1" value={form.lateralEntrySeats} onChange={(event) => setForm({ ...form, lateralEntrySeats: event.target.value })} /></label>
        {editingId !== null && <label className="staff-check"><input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} /> Department active</label>}
        <div className="staff-form-actions">
          <button type="submit" className="staff-button staff-button-primary" disabled={busy}>{busy ? "Saving…" : editingId === null ? "Create department" : "Save changes"}</button>
          {editingId !== null && <button type="button" className="staff-button staff-button-quiet" onClick={resetForm}>Cancel edit</button>}
        </div>
      </form>
      <Message error={error} success={success} />
      <div className="staff-record-list">
        <h3>Department list</h3>
        {loading && <p role="status">Loading departments…</p>}
        {departments.map((department) => (
          <article className="staff-record" key={department.id}>
            <div><strong>{department.name} <small>({department.code})</small></strong><span>{department.description}</span>
              <small>{[
                department.regularSeats != null && `Regular: ${department.regularSeats}`,
                department.ewsSeats != null && `EWS: ${department.ewsSeats}`,
                department.tfwSeats != null && `TFW: ${department.tfwSeats}`,
                department.lateralEntrySeats != null && `Lateral: ${department.lateralEntrySeats}`,
              ].filter(Boolean).join(" · ")}</small>
              <small>{department.active ? "Active" : "Inactive"}</small></div>
            <div className="staff-record-actions">
              <button type="button" className="staff-button staff-button-quiet" onClick={() => {
                setEditingId(department.id);
                setForm({
                  code: department.code,
                  name: department.name,
                  description: department.description || "",
                  active: department.active,
                  regularSeats: department.regularSeats ?? "",
                  ewsSeats: department.ewsSeats ?? "",
                  tfwSeats: department.tfwSeats ?? "",
                  lateralEntrySeats: department.lateralEntrySeats ?? "",
                });
              }}>Edit</button>
              {department.active && <button type="button" className="staff-button staff-button-danger" onClick={() => deactivate(department)}>Deactivate</button>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function NoticeManager({ token, onSessionChange }) {
  const { t } = useLanguage();
  const [notices, setNotices] = useState([]);
  const [form, setForm] = useState(emptyNoticeForm());
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadNotices() {
    setLoading(true);
    try {
      setNotices(await apiRequest("/notices/manage", { token }));
      setError("");
    } catch (requestError) {
      handleRequestError(requestError, setError, onSessionChange);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadNotices(); }, [token]);

  function resetForm() {
    setEditingId(null);
    setForm(emptyNoticeForm());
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
      const savedNotice = await apiRequest(creating ? "/notices" : `/notices/${editingId}`, {
        token,
        method: creating ? "POST" : "PUT",
        body: {
          title: form.title,
          content: form.content,
          category: form.category,
          link: form.link || null,
          published: form.published,
        },
      });
      if (form.pdfFile) {
        const upload = new FormData();
        upload.append("file", form.pdfFile);
        try {
          await apiRequest(`/notices/${savedNotice.id}/attachment`, { token, method: "POST", body: upload });
        } catch (uploadError) {
          setEditingId(savedNotice.id);
          await loadNotices();
          setError(`Notice details were saved, but its PDF upload failed: ${uploadError.message}`);
          return;
        }
      } else if (form.removePdf && form.attachmentName) {
        await apiRequest(`/notices/${savedNotice.id}/attachment`, { token, method: "DELETE" });
      }
      resetForm();
      await loadNotices();
      setSuccess(creating ? "Notice created." : "Notice updated.");
    } catch (requestError) {
      handleRequestError(requestError, setError, onSessionChange);
    } finally {
      setBusy(false);
    }
  }

  async function deleteNotice(notice) {
    if (!window.confirm(`Delete "${notice.title}"?`)) return;
    try {
      await apiRequest(`/notices/${notice.id}`, { token, method: "DELETE" });
      setSuccess("Notice deleted.");
      await loadNotices();
    } catch (requestError) {
      handleRequestError(requestError, setError, onSessionChange);
    }
  }

  return (
    <section className="staff-panel">
      <div className="staff-panel-heading"><div><p className="staff-eyebrow">PUBLIC INFORMATION</p><h2>Notices</h2></div></div>
      <p className="staff-guidance">{t("Only notices marked as Published appear on the public website. Drafts stay in this staff list until they are published.")}</p>
      <form className="staff-form staff-form-grid" onSubmit={submit}>
        <label>Title<input required maxLength={180} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
        <label>Category<input required maxLength={60} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} /></label>
        <label className="staff-field-wide">Notice text<textarea required maxLength={10000} rows={4} value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} /></label>
        <label className="staff-field-wide">External list or related link (optional)<input type="url" maxLength={2048} placeholder="https://example.edu/notice" value={form.link} onChange={(event) => setForm({ ...form, link: event.target.value })} /></label>
        <label className="staff-field-wide">Attach PDF (maximum 10 MB)<input type="file" accept=".pdf,application/pdf" onChange={(event) => setForm({ ...form, pdfFile: event.target.files?.[0] || null, removePdf: false })} /></label>
        {form.attachmentName && <p className="staff-field-wide">Current PDF: {form.attachmentName}</p>}
        {form.attachmentName && !form.pdfFile && <label className="staff-check"><input type="checkbox" checked={form.removePdf} onChange={(event) => setForm({ ...form, removePdf: event.target.checked })} /> Remove current PDF</label>}
        <label className="staff-check"><input type="checkbox" checked={form.published} onChange={(event) => setForm({ ...form, published: event.target.checked })} /> Publish notice on public website</label>
        <div className="staff-form-actions">
          <button type="submit" className="staff-button staff-button-primary" disabled={busy}>{busy ? "Saving…" : editingId === null ? "Create notice" : "Save changes"}</button>
          {editingId !== null && <button type="button" className="staff-button staff-button-quiet" onClick={resetForm}>Cancel edit</button>}
        </div>
      </form>
      <Message error={error} success={success} />
      <div className="staff-record-list">
        <h3>All notices</h3>
        {loading && <p role="status">Loading notices…</p>}
        {!loading && notices.length === 0 && <p className="staff-guidance">{t("No notices have been created yet. Enter the notice details above and select Publish notice on public website to make one visible.")}</p>}
        {notices.map((notice) => (
          <article className="staff-record" key={notice.id}>
            <div><strong>{notice.title}</strong><span>{notice.category}</span><small><span className={`staff-state-tag ${notice.published ? "is-success" : "is-warning"}`}>{notice.published ? "Published" : "Draft"}</span>{notice.attachmentName ? ` · PDF: ${notice.attachmentName}` : ""}</small></div>
            <div className="staff-record-actions">
              <button type="button" className="staff-button staff-button-quiet" onClick={() => { setEditingId(notice.id); setForm({ title: notice.title, content: notice.content, category: notice.category, link: notice.link || "", published: notice.published, pdfFile: null, attachmentName: notice.attachmentName || "", removePdf: false }); }}>Edit</button>
              <button type="button" className="staff-button staff-button-danger" onClick={() => deleteNotice(notice)}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function emptyNoticeForm() {
  return { title: "", content: "", category: "General", link: "", published: false, pdfFile: null, attachmentName: "", removePdf: false };
}
