import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { BadgeCheck, Camera, KeyRound, Monitor, Smartphone, User, UserCog } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.js";
import * as authApi from "../api/auth.api.js";
import Input, { PasswordInput } from "../components/ui/Input.jsx";
import Button from "../components/ui/Button.jsx";
import Avatar from "../components/Avatar.jsx";
import RoleBadge from "../components/RoleBadge.jsx";
import Modal from "../components/ui/Modal.jsx";
import PasswordStrength from "../components/PasswordStrength.jsx";
import Spinner from "../components/Spinner.jsx";
import { imageError, IMAGE_TYPES } from "../components/AvatarPicker.jsx";
import { ROLES } from "../config/roles.js";
import { getErrorMessage, getFieldErrors } from "../utils/errors.js";
import { isPhone, passwordError } from "../utils/validate.js";

const sections = [
  { id: "details", label: "Profile", hint: "Name, phone and email", icon: User },
  { id: "security", label: "Password", hint: "Change your password", icon: KeyRound },
  { id: "devices", label: "Devices", hint: "Where you are signed in", icon: Monitor },
  { id: "account", label: "Account", hint: "Sign out or delete", icon: UserCog },
];

const formatDate = (value, withTime = false) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        ...(withTime && { hour: "numeric", minute: "2-digit" }),
      })
    : "—";

export default function Profile() {
  const [params, setParams] = useSearchParams();
  const active = sections.some((s) => s.id === params.get("tab")) ? params.get("tab") : "details";

  return (
    <div className="mx-auto max-w-[1700px] px-5 pt-8 pb-20 sm:px-8 sm:pt-10">
      <ProfileHeader />

      <div className="mt-8 grid gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[320px_minmax(0,1fr)]">
        {/* Section menu: a row of tabs on phones, a side list on wider screens */}
        <nav aria-label="Profile sections" className="-mx-5 overflow-x-auto px-5 lg:sticky lg:top-24 lg:mx-0 lg:self-start lg:overflow-visible lg:px-0">
          <ul className="flex gap-1 rounded-full bg-stone-200/60 p-1 lg:flex-col lg:gap-1.5 lg:rounded-3xl lg:border lg:border-stone-200/80 lg:bg-white lg:p-3 lg:shadow-[0_18px_40px_-28px_rgba(28,25,23,0.4)]">
            {sections.map(({ id, label, hint, icon: Icon }) => (
              <li key={id} className="flex-1 lg:flex-none">
                <button
                  type="button"
                  onClick={() => setParams(id === "details" ? {} : { tab: id }, { replace: true })}
                  aria-current={active === id ? "page" : undefined}
                  className={`flex min-h-11 w-full items-center justify-center gap-3 rounded-full px-4 py-2.5 text-sm whitespace-nowrap transition-all duration-200 lg:min-h-16 lg:justify-start lg:rounded-2xl lg:py-3 ${
                    active === id
                      ? "bg-white font-medium text-stone-900 shadow-sm lg:bg-stone-900 lg:text-white lg:shadow-md"
                      : "text-stone-600 hover:text-stone-900 lg:hover:bg-stone-100"
                  }`}
                >
                  <span className={`hidden size-10 shrink-0 place-items-center rounded-xl lg:grid ${active === id ? "bg-amber-400 text-stone-900" : "bg-stone-100 text-stone-500"}`}>
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="text-left">
                    <span className="block text-[15px] font-medium">{label}</span>
                    <span className={`hidden text-xs font-normal lg:block ${active === id ? "text-stone-300" : "text-stone-500"}`}>{hint}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0">
          {active === "details" && <DetailsSection />}
          {active === "security" && <PasswordSection />}
          {active === "devices" && <DevicesSection />}
          {active === "account" && <AccountSection />}
        </div>
      </div>
    </div>
  );
}

// ---------------- Header: photo, name, quick facts ----------------
function ProfileHeader() {
  const { user, updateSession } = useAuth();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const run = async (request) => {
    setBusy(true);
    try {
      const result = await request();
      updateSession(result);
      toast.success(result.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const upload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const error = imageError(file);
    if (error) return toast.error(error);
    const body = new FormData();
    body.append("avatar", file);
    run(() => authApi.updateAvatar(body));
  };

  return (
    <header className="relative isolate overflow-hidden rounded-[2rem] bg-stone-950 px-6 py-8 text-white sm:px-10 sm:py-10 lg:px-14 lg:py-12">
      <div className="pointer-events-none absolute -top-24 -right-10 -z-10 size-80 rounded-full bg-amber-500/25 blur-[100px]" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-stone-900 via-stone-950 to-stone-950" aria-hidden="true" />
      <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-5 sm:gap-7">
        <div className="group relative shrink-0">
          <Avatar user={user} size="xl" className="ring-4 ring-white/15 shadow-xl" />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="absolute inset-0 flex items-center justify-center rounded-full bg-stone-950/55 text-xs font-medium text-white opacity-0
              transition group-hover:opacity-100 focus-visible:opacity-100"
            aria-label="Change profile photo"
          >
            Change
          </button>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="absolute right-0 bottom-0 grid size-8 place-items-center after:absolute after:-inset-2 after:content-[''] rounded-full border-2 border-stone-950 bg-amber-400 text-stone-900 shadow-sm transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            aria-label="Upload profile photo"
          >
            <Camera className="size-3.5" aria-hidden="true" />
          </button>
          {busy && (
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70 text-stone-700">
              <Spinner />
            </span>
          )}
          <input ref={inputRef} type="file" accept={IMAGE_TYPES.join(",")} className="hidden" onChange={upload} />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <RoleBadge role={user.role} />
            {user.isEmailVerified && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                <BadgeCheck className="size-3.5" /> Verified
              </span>
            )}
          </div>
          <h1 className="mt-2 truncate font-display text-[40px] leading-none tracking-tight text-white sm:text-5xl lg:text-6xl">
            {user.name}
          </h1>
          <p className="mt-2 truncate text-sm text-stone-300">{user.email}</p>
          <div className="mt-3 flex gap-4 text-[13px]">
            <button
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="min-h-11 text-stone-200 underline decoration-white/30 underline-offset-4 hover:decoration-white"
            >
              {user.avatar?.url ? "Change photo" : "Add photo"}
            </button>
            {user.avatar?.url && (
              <button
                onClick={() => run(authApi.removeAvatar)}
                disabled={busy}
                className="min-h-11 text-stone-400 underline decoration-white/30 underline-offset-4 hover:text-red-400 hover:decoration-red-400"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm lg:min-w-[22rem]">
        <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 backdrop-blur">
          <dt className="text-xs tracking-wider text-stone-400 uppercase">Member since</dt>
          <dd className="mt-1.5 text-base font-medium text-white">{formatDate(user.createdAt)}</dd>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 backdrop-blur">
          <dt className="text-xs tracking-wider text-stone-400 uppercase">Last login</dt>
          <dd className="mt-1.5 text-base font-medium text-white">{formatDate(user.lastLoginAt)}</dd>
        </div>
      </dl>
      </div>
    </header>
  );
}

// ---------------- Shared section layout ----------------
function Section({ title, description, children, footer, tone }) {
  return (
    <section
      className={`overflow-hidden rounded-3xl border bg-white shadow-[0_12px_36px_-26px_rgba(28,25,23,0.35)] ${tone === "danger" ? "border-red-200" : "border-stone-200/80"}`}
    >
      <div className="px-6 pt-6 sm:px-8 sm:pt-7">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900">{title}</h2>
        {description && <p className="mt-1 max-w-lg text-sm text-stone-500">{description}</p>}
      </div>
      <div className="px-6 py-6 sm:px-8">{children}</div>
      {footer && (
        <div
          className={`flex items-center justify-between gap-4 border-t px-6 py-3.5 sm:px-8 ${
            tone === "danger" ? "border-red-100 bg-red-50/50" : "border-stone-100 bg-stone-50/70"
          }`}
        >
          {footer}
        </div>
      )}
    </section>
  );
}

// ---------------- Name and phone ----------------
function DetailsSection() {
  const { user, updateSession } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const changed = form.name.trim() !== user.name || form.phone.trim() !== user.phone;

  const change = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = "Name must be at least 2 characters";
    if (!isPhone(form.phone)) next.phone = "Include the country code, e.g. +91";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const result = await authApi.updateProfile({ name: form.name.trim(), phone: form.phone.trim() });
      updateSession(result);
      toast.success(result.message);
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <Section
        title="Personal details"
        description="Your name and phone number. Your email is your login and can't be changed."
        footer={
          <>
            <p className="text-xs text-stone-500">{changed ? "You have unsaved changes." : "All changes saved."}</p>
            <Button type="submit" size="sm" loading={loading} disabled={!changed}>
              Save
            </Button>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Full name" name="name" autoComplete="name" value={form.name} onChange={change} error={errors.name} />
          <Input
            label="Phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={change}
            error={errors.phone}
          />
          <Input
            label="Email"
            value={user.email}
            disabled
            className="sm:col-span-2"
            labelAside={
              user.isEmailVerified && <span className="text-xs text-emerald-700">Verified</span>
            }
          />
        </div>
      </Section>
    </form>
  );
}

// ---------------- Change password ----------------
function PasswordSection() {
  const { updateSession } = useAuth();
  const empty = { currentPassword: "", newPassword: "", confirm: "" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const change = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.currentPassword) next.currentPassword = "Enter your current password";
    const pwError = passwordError(form.newPassword);
    if (pwError) next.newPassword = pwError;
    if (form.confirm !== form.newPassword) next.confirm = "Passwords don't match";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const result = await authApi.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      updateSession(result);
      setForm(empty);
      toast.success(result.message);
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <Section
        title="Password"
        description="Use at least 8 characters with a letter and a number. Changing it logs out your other devices."
        footer={
          <>
            <p className="text-xs text-stone-500">Forgot it? Log out and use “Forgot password”.</p>
            <Button type="submit" size="sm" loading={loading}>
              Update password
            </Button>
          </>
        }
      >
        <div className="max-w-sm space-y-5">
          <PasswordInput
            label="Current password"
            name="currentPassword"
            autoComplete="current-password"
            value={form.currentPassword}
            onChange={change}
            error={errors.currentPassword}
          />
          <div>
            <PasswordInput
              label="New password"
              name="newPassword"
              autoComplete="new-password"
              value={form.newPassword}
              onChange={change}
              error={errors.newPassword}
            />
            <PasswordStrength password={form.newPassword} />
          </div>
          <PasswordInput
            label="Confirm new password"
            name="confirm"
            autoComplete="new-password"
            value={form.confirm}
            onChange={change}
            error={errors.confirm}
          />
        </div>
      </Section>
    </form>
  );
}

// ---------------- Logged-in devices ----------------
const deviceName = (ua = "") => {
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
      ? "Android"
      : /iPhone|iPad/.test(ua)
        ? "iOS"
        : /Mac OS/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "an unknown device";
  return { label: `${browser} on ${os}`, mobile: /Android|iPhone|iPad/.test(ua) };
};

function DevicesSection() {
  const { clearSession } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState(null);
  const [busyId, setBusyId] = useState("");

  const load = () =>
    authApi
      .getSessions()
      .then((result) => setSessions(result.sessions))
      .catch((err) => toast.error(getErrorMessage(err)));

  useEffect(() => {
    load();
  }, []);

  const revoke = async (id) => {
    setBusyId(id);
    try {
      await authApi.revokeSession(id);
      toast.success("Device logged out");
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId("");
    }
  };

  const signOutEverywhere = async () => {
    try {
      await authApi.logoutAllDevices();
      navigate("/", { replace: true }); // home first, then end the session
      clearSession();
      toast.success("Logged out from all devices");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Section
      title="Devices"
      description="Everywhere you're logged in right now. Log out any device you don't recognise."
      footer={
        <>
          <p className="text-xs text-stone-500">Lost a device? Log out of all of them.</p>
          <Button variant="secondary" size="sm" onClick={signOutEverywhere}>
            Log out everywhere
          </Button>
        </>
      }
    >
      {!sessions ? (
        <div className="flex justify-center py-6 text-stone-400">
          <Spinner />
        </div>
      ) : (
        <ul className="-my-3 divide-y divide-stone-100">
          {sessions.map((s) => {
            const device = deviceName(s.userAgent);
            const Icon = device.mobile ? Smartphone : Monitor;
            return (
              <li key={s.id} className="flex items-center justify-between gap-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-500">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-stone-900">
                      {device.label}
                      {s.isCurrent && <span className="ml-2 text-xs font-normal text-emerald-700">· This device</span>}
                    </p>
                    <p className="truncate text-xs text-stone-500">
                      {s.ip} · last active {formatDate(s.lastUsedAt, true)}
                    </p>
                  </div>
                </div>
                {!s.isCurrent && (
                  <Button variant="ghost" size="sm" loading={busyId === s.id} onClick={() => revoke(s.id)}>
                    Log out
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

// ---------------- Delete account ----------------
function AccountSection() {
  const { user } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isAdmin = user.role === ROLES.ADMIN;

  return (
    <div className="space-y-6">
      <Section title="Account" description="Facts about your account.">
        <dl className="-my-3 divide-y divide-stone-100 text-sm">
          {[
            ["Account type", <RoleBadge key="r" role={user.role} />],
            ["Email status", user.isEmailVerified ? "Verified" : "Not verified"],
            ["Created", formatDate(user.createdAt, true)],
            ["Last login", formatDate(user.lastLoginAt, true)],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-4 py-3">
              <dt className="text-stone-500">{label}</dt>
              <dd className="text-stone-900">{value}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section
        tone="danger"
        title="Delete account"
        description={
          isAdmin
            ? "Admin accounts can't be deleted from here. Ask another admin to change your role first."
            : "Permanently removes your profile, photo and every session. This can't be undone."
        }
        footer={
          !isAdmin && (
            <>
              <p className="text-xs text-red-800/80">You'll be asked for your password.</p>
              <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)}>
                Delete account…
              </Button>
            </>
          )
        }
      />

      {confirmOpen && <DeleteDialog onClose={() => setConfirmOpen(false)} />}
    </div>
  );
}

function DeleteDialog({ onClose }) {
  const { clearSession } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await authApi.deleteAccount(password);
      navigate("/", { replace: true }); // home first, then end the session
      clearSession();
      toast.success(result.message);
    } catch (err) {
      setError(getFieldErrors(err).password || getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <Modal open onClose={onClose} labelledBy="delete-title">
      <h2 id="delete-title" className="pr-6 font-display text-[30px] leading-tight text-stone-900">
        Delete your account?
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-stone-500">
        Your profile, photo and sessions will be removed for good. There's no way to bring them back.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <PasswordInput
          label="Your password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError("");
          }}
          error={error}
        />
        <Input
          label={
            <>
              Type <span className="font-mono text-stone-900">DELETE</span> to confirm
            </>
          }
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          autoComplete="off"
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={loading} disabled={!password || confirmText !== "DELETE"}>
            Delete forever
          </Button>
        </div>
      </form>
    </Modal>
  );
}
