import { useEffect, useId, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.js";
import { getErrorMessage, getFieldErrors } from "../utils/errors.js";
import { isEmail, isMobile, passwordError, passwordScore } from "../utils/validate.js";
import { calm } from "./engine.js";
import { today } from "./fleet.js";

/* ---------- One set of checks, the same as the server's ---------- */
export const OK = {
  name: (v) => (v.trim().length < 2 ? "Enter your name" : ""),
  email: (v) => (isEmail(v) ? "" : "Enter a valid email"),
  phone: (v) => (!v ? "Enter your mobile number" : isMobile(v) ? "" : v.startsWith("+91") ? "Enter a 10-digit mobile number" : "This number is not complete"),
  password: passwordError,
  need: (text) => (v) => (String(v).trim().length < 2 ? text : ""),
  yes: (text) => (v) => (v ? "" : text),
  future: (text) => (v) => (!v ? text : v < today() ? "Date cannot be in the past" : ""),
};
const FILES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export const ACCEPT = FILES.join(",");
export const fileError = (f) => (!FILES.includes(f.type) ? "File must be JPG, PNG, WEBP or PDF" : f.size > 5 * 1024 * 1024 ? "File must be under 5 MB" : "");

/* ---------- Form state: values, messages, sending ----------
   rules: { field: (value, allValues) => message or "" } */
export function useForm(start, rules) {
  const [values, setValues] = useState(start);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const form = useRef(null);

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => ({ ...e, [name]: "" }));
    setFailed("");
  };
  const bind = (name) => ({ name, value: values[name], error: errors[name], onChange: (e) => set(name, e.target.type === "checkbox" ? e.target.checked : e.target.value) });
  const focusFirst = (found) => {
    const first = Object.keys(found).find((k) => found[k]);
    if (first) requestAnimationFrame(() => form.current?.querySelector(`[name="${first}"]`)?.focus());
    return !!first;
  };
  // Runs job when every field is right. Messages from the server go next to the field they are about.
  const submit = (job) => async (e) => {
    e.preventDefault();
    if (busy) return;
    const found = Object.fromEntries(Object.keys(rules).map((k) => [k, rules[k](values[k], values)]));
    setErrors(found);
    if (focusFirst(found)) return;
    setBusy(true);
    setFailed("");
    try {
      await job(values);
    } catch (err) {
      const fields = getFieldErrors(err), known = Object.keys(fields).some((k) => k in values);
      if (known) { setErrors(fields); focusFirst(fields); }
      if (!known) setFailed(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  // How many fields are filled in correctly, from 0 to 1. The car on the sign-in pages follows it.
  const names = Object.keys(rules), done = names.filter((k) => values[k] !== "" && !rules[k](values[k], values)).length / (names.length || 1);
  return { values, errors, busy, failed, done, form, set, setValues, setErrors, setFailed, bind, submit };
}

// People who are signed in don't type their details twice
export function usePrefill({ setValues }) {
  const { user } = useAuth();
  useEffect(() => {
    if (user) setValues((v) => ({ ...v, name: v.name || user.name || "", email: v.email || user.email || "", phone: v.phone || user.phone || "" }));
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
}

const Err = ({ id, text }) => <p className="err" role="alert" id={id}>{text}</p>;
const bad = (error, id) => ({ "aria-invalid": !!error, "aria-describedby": error ? id : undefined });

export function Field({ label, error, all, as: Tag = "input", children, ...props }) {
  const id = useId();
  return (
    <div className={`field${all ? " all" : ""}`}>
      <label className="field"><span>{label}</span><Tag {...props} {...bad(error, id)}>{children}</Tag></label>
      <Err id={id} text={error} />
    </div>
  );
}

const COLOURS = ["#c3261a", "#c3261a", "#e09a00", "#1b8a5a", "#0b6b43"];
export function PasswordField({ label, error, meter, ...props }) {
  const id = useId(), [show, setShow] = useState(false), n = passwordScore(props.value);
  return (
    <div className="field">
      <span className="label-row"><label htmlFor={id}><span>{label}</span></label><button type="button" className="linkish" style={{ padding: 0 }} onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button></span>
      <input type={show ? "text" : "password"} id={id} {...props} {...bad(error, `${id}e`)} />
      {meter && <span className="meter" aria-hidden="true" style={{ "--c": COLOURS[n] }}>{[0, 1, 2, 3].map((k) => <i key={k} className={props.value && k < n ? "on" : undefined} />)}</span>}
      <Err id={`${id}e`} text={error} />
    </div>
  );
}

export function Tick({ error, value, children, ...props }) {
  const id = useId();
  return <div className="tick-box"><label className="tick"><input type="checkbox" checked={value} {...props} {...bad(error, id)} /><span>{children}</span></label><Err id={id} text={error} /></div>;
}

export function FileDrop({ name, file, text = "Choose a photo or PDF", hint, error, onPick, disabled }) {
  const id = useId();
  const pick = (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (f) { const wrong = fileError(f); onPick(wrong ? null : f, wrong); }
  };
  return (
    <div className="field">
      <label className={`drop${file ? " has" : ""}`}><input type="file" name={name} accept={ACCEPT} disabled={disabled} onChange={pick} {...bad(error, id)} /><b>{file || text}</b><span className="hint">{hint}</span></label>
      <Err id={id} text={error} />
    </div>
  );
}

/* Six boxes for the code from the email. Typing, pasting, autofill, arrows and backspace all work. */
export function CodeField({ value, onChange, error }) {
  const box = useRef(null), latest = useRef(value), id = useId();
  latest.current = value;
  const cells = (v) => Array.from({ length: 6 }, (_, i) => v[i] || " ");
  const at = (i) => box.current.children[Math.max(0, Math.min(5, i))];
  const put = (list) => { latest.current = list.join("").trimEnd(); onChange(latest.current); };
  const type = (i, e) => {
    const old = cells(latest.current)[i].trim();
    let d = e.target.value.replace(/\D/g, "");
    if (old && d.length > 1) d = d.replace(old, "");
    if (!d) return;
    const list = cells(latest.current);
    [...d].slice(0, 6 - i).forEach((ch, k) => { list[i + k] = ch; });
    put(list);
    at(i + d.length).focus();
  };
  const key = (i, e) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const list = cells(latest.current), k = list[i].trim() || !i ? i : i - 1;
      list[k] = " ";
      put(list);
      at(k).focus();
    }
    if (e.key === "ArrowLeft") at(i - 1).focus();
    if (e.key === "ArrowRight") at(i + 1).focus();
  };
  const paste = (e) => {
    const d = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!d) return;
    e.preventDefault();
    put(cells(d));
    at(d.length).focus();
  };
  return (
    <div className="field"><span>6-digit code</span>
      <div className="code" role="group" aria-label="6-digit code" ref={box} onPaste={paste}>
        {cells(value).map((c, i) => <input key={i} inputMode="numeric" name={i ? undefined : "otp"} aria-label={`Digit ${i + 1}`} autoComplete={i ? "off" : "one-time-code"} value={c.trim()} onChange={(e) => type(i, e)} onKeyDown={(e) => key(i, e)} onFocus={(e) => e.target.select()} {...bad(error, id)} />)}
      </div>
      <Err id={id} text={error} />
    </div>
  );
}

export function Submit({ busy, failed, children, wide, disabled }) {
  return (
    <>
      <button className={`btn big${wide ? " wide" : ""}`} type="submit" disabled={busy || disabled}>{busy ? "Please wait…" : children}</button>
      {failed && <p className="err" role="alert">{failed}</p>}
    </>
  );
}

// Replaces a form once it has been sent, and brings the message into view
export function Done({ title, text, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current, y = d.getBoundingClientRect().top;
    d.focus({ preventScroll: true });
    if (y < 90 || y > innerHeight * 0.7) window.scrollTo({ top: y + scrollY - 160, behavior: calm ? "auto" : "smooth" });
  }, []);
  return <div className="done" tabIndex={-1} ref={ref}><h2>{title}</h2><p className="lead">{text}</p>{children}</div>;
}
