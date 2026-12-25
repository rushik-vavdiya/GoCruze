import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import * as authApi from "../api/auth.api.js";
import { IMAGE_TYPES, imageError } from "../components/AvatarPicker.jsx";
import { ROLES, roleLabel } from "../config/roles.js";
import PushSwitch from "../notifications/PushSwitch.jsx";
import { useNotifications } from "../notifications/NotificationContext.js";
import { useAuth } from "../context/AuthContext.js";
import AccountTop from "../storefront/account.jsx";
import { useTitle } from "../storefront/fleet.js";
import { Field, OK, PasswordField, Submit, useForm } from "../storefront/forms.jsx";
import PhoneField from "../storefront/PhoneField.jsx";
import { Dialog, Sum } from "../storefront/ui.jsx";
import { getErrorMessage } from "../utils/errors.js";

const when = (value, time) => (value ? new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", ...(time && { hour: "numeric", minute: "2-digit" }) }) : "Not known");
const deviceName = (a = "") => {
  const browser = /Edg\//.test(a) ? "Edge" : /OPR\//.test(a) ? "Opera" : /Chrome\//.test(a) ? "Chrome" : /Firefox\//.test(a) ? "Firefox" : /Safari\//.test(a) ? "Safari" : "Browser";
  const system = /Windows/.test(a) ? "Windows" : /Android/.test(a) ? "Android" : /iPhone|iPad/.test(a) ? "iOS" : /Mac OS/.test(a) ? "macOS" : /Linux/.test(a) ? "Linux" : "an unknown device";
  return `${browser} on ${system}`;
};

function Photo() {
  const { user, updateSession } = useAuth(), input = useRef(null), [busy, setBusy] = useState(false), url = user.avatar?.url;
  const send = async (job) => {
    setBusy(true);
    try { const r = await job(); updateSession(r); toast.success(r.message); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };
  const pick = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const wrong = imageError(file);
    if (wrong) return toast.error(wrong);
    const body = new FormData();
    body.append("avatar", file);
    send(() => authApi.updateAvatar(body));
  };
  return (
    <div className="face">
      {url ? <img src={url} alt="Your profile photo" /> : <span aria-hidden="true">{user.name[0]?.toUpperCase()}</span>}
      <button type="button" className="btn line" disabled={busy} onClick={() => input.current.click()}>{busy ? "Please wait…" : url ? "Change photo" : "Add photo"}</button>
      {url && !busy && <button type="button" className="linkish" onClick={() => send(authApi.removeAvatar)}>Remove</button>}
      <input ref={input} type="file" hidden accept={IMAGE_TYPES.join(",")} aria-label="Profile photo" onChange={pick} />
    </div>
  );
}

function Details() {
  const { user, updateSession } = useAuth(), [said, setSaid] = useState("");
  const f = useForm({ name: user.name, phone: user.phone || "" }, { name: OK.name, phone: OK.phone });
  const submit = f.submit(async (v) => { setSaid(""); updateSession(await authApi.updateProfile({ name: v.name.trim(), phone: v.phone.trim() })); setSaid("Saved."); });
  return (
    <section className="panel"><h2>Personal details</h2><p>Your email is your login and can’t be changed.</p><Photo />
      <form className="stack" ref={f.form} onSubmit={submit} noValidate>
        <Field label="Full name" autoComplete="name" {...f.bind("name")} />
        <PhoneField label="Mobile number" {...f.bind("phone")} />
        <Field label="Email" type="email" value={user.email} disabled readOnly />
        <Submit busy={f.busy} failed={f.failed}>Save details</Submit><p className="said-ok" role="status">{said}</p>
      </form></section>
  );
}

function Password() {
  const { updateSession } = useAuth(), [said, setSaid] = useState(""), empty = { currentPassword: "", newPassword: "", again: "" };
  const f = useForm(empty, { currentPassword: (v) => (v ? "" : "Enter your current password"), newPassword: OK.password, again: (v, all) => (v && v === all.newPassword ? "" : "Passwords don’t match") });
  const submit = f.submit(async ({ currentPassword, newPassword }) => {
    setSaid("");
    updateSession(await authApi.changePassword({ currentPassword, newPassword }));
    f.setValues(empty);
    setSaid("Password updated. Other devices are signed out.");
  });
  return (
    <section className="panel"><h2>Password</h2><p>Use at least 8 characters with a letter and a number.</p>
      <form className="stack" ref={f.form} onSubmit={submit} noValidate>
        <PasswordField label="Current password" autoComplete="current-password" {...f.bind("currentPassword")} />
        <PasswordField label="New password" autoComplete="new-password" meter {...f.bind("newPassword")} />
        <PasswordField label="Confirm new password" autoComplete="new-password" {...f.bind("again")} />
        <Submit busy={f.busy} failed={f.failed}>Update password</Submit><p className="said-ok" role="status">{said}</p>
      </form></section>
  );
}

function Devices() {
  const { logout, clearSession } = useAuth(), navigate = useNavigate();
  const [list, setList] = useState(null), [error, setError] = useState(""), [busy, setBusy] = useState("");
  const load = useCallback(() => authApi.getSessions().then((r) => { setList(r.sessions); setError(""); }).catch((err) => setError(getErrorMessage(err))), []);
  useEffect(() => { load(); }, [load]);
  const revoke = async (id) => {
    setBusy(id);
    try { await authApi.revokeSession(id); toast.success("Device signed out"); await load(); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(""); }
  };
  // Home first, then end the session, otherwise this page would send the visitor to sign in
  const out = async () => { navigate("/", { replace: true }); await logout(); toast.success("Signed out"); };
  const outAll = async () => {
    setBusy("all");
    try { await authApi.logoutAllDevices(); navigate("/", { replace: true }); clearSession(); toast.success("Signed out on every device"); } catch (err) { toast.error(getErrorMessage(err)); setBusy(""); }
  };
  return (
    <section className="panel"><h2>Devices</h2><p>Where you are signed in right now.</p>
      {error && <p className="err" role="alert">{error}</p>}
      <ul className="devices">{(list || []).map((s) => <li key={s.id}><span><b>{deviceName(s.userAgent)}</b>{s.isCurrent ? ", this device" : ""}<small>Last used {when(s.lastUsedAt || s.createdAt, true)}</small></span>{!s.isCurrent && <button type="button" className="linkish" disabled={!!busy} onClick={() => revoke(s.id)}>Sign out</button>}</li>)}</ul>
      <div className="row"><button type="button" className="btn big line" onClick={out}>Sign out</button><button type="button" className="btn big line" disabled={!!busy} onClick={outAll}>Sign out everywhere</button></div></section>
  );
}

function Account() {
  const { user, clearSession } = useAuth(), navigate = useNavigate(), admin = user.role === ROLES.ADMIN;
  const [open, setOpen] = useState(false), [typed, setTyped] = useState("");
  const f = useForm({ password: "" }, { password: (v) => (v ? "" : "Enter your password") });
  const close = () => { setOpen(false); setTyped(""); f.set("password", ""); };
  const submit = f.submit(async ({ password }) => {
    const { message } = await authApi.deleteAccount(password);
    navigate("/", { replace: true });
    clearSession();
    toast.success(message);
  });
  return (
    <section className="panel"><h2>Your account</h2>
      <Sum rows={[["Account type", roleLabel(user.role)], ["Email", user.isEmailVerified ? "Verified" : "Not verified"], ["Created", when(user.createdAt)], ["Last sign-in", when(user.lastLoginAt, true)]]} />
      <h2 style={{ marginTop: "2rem" }}>Delete account</h2>
      <p>{admin ? "Admin accounts can’t be deleted here. Ask another admin to change your role first." : "Permanently removes your profile, photo and sign-ins. This can’t be undone."}</p>
      {!admin && <button type="button" className="btn big stop" onClick={() => setOpen(true)}>Delete account</button>}
      <Dialog open={open} onClose={close} aria-labelledby="sureT">
        <h2 id="sureT">Delete your account?</h2><p>Your profile, photo and sign-ins will be removed for good.</p>
        <form className="stack" style={{ marginTop: "1rem" }} ref={f.form} onSubmit={submit} noValidate>
          <PasswordField label="Your password" autoComplete="current-password" {...f.bind("password")} />
          <label className="field"><span>Type DELETE to confirm</span><input autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} /></label>
          {f.failed && <p className="err" role="alert">{f.failed}</p>}
          <div className="row"><button type="submit" className="btn big stop" disabled={f.busy || typed !== "DELETE"}>{f.busy ? "Please wait…" : "Delete forever"}</button><button type="button" className="btn big line" onClick={close}>Go back</button></div>
        </form>
      </Dialog></section>
  );
}

function Notices() {
  const { pushKey } = useNotifications();
  return pushKey ? <section className="panel"><h2>Notifications</h2><p>Booking news, answers to your messages and reminders.</p><PushSwitch /></section> : null;
}

export default function Profile() {
  useTitle("Profile");
  const { user } = useAuth();
  return (
    <>
      <AccountTop car="bmw" scene="bmw" title={user.name} text={`Member since ${when(user.createdAt)}`} />
      <section className="wrap end"><div className="prof"><Details /><Password /><Devices /><Notices /><Account /></div></section>
    </>
  );
}
