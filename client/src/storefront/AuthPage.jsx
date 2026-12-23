import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { CONTACT } from "../config/app.js";
import { homeForRole, useAuth } from "../context/AuthContext.js";
import useCountdown from "../hooks/useCountdown.js";
import { getErrorMessage } from "../utils/errors.js";
import { calm } from "./engine.js";
import { TEL, useTitle } from "./fleet.js";
import { AuthScene } from "./scenes.jsx";
import { Arrow, Logo } from "./ui.jsx";

/* After signing in, the car drives off and then the next page opens */
export function useEnter() {
  const navigate = useNavigate(), { state } = useLocation(), timer = useRef(0);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  const hold = () => setLeaving(true); // before the account is set, so the page doesn't jump away
  const release = () => setLeaving(false);
  const go = (user) => { timer.current = setTimeout(() => navigate(state?.from || homeForRole(user.role), { replace: true }), calm ? 0 : 750); };
  return { leaving, hold, release, go };
}

export default function AuthPage({ title, car, big, text, progress, leaving = false, children }) {
  const { user, loading } = useAuth(), { state, pathname } = useLocation();
  const [away, setAway] = useState(false);
  useTitle(title);
  useEffect(() => { setAway(leaving && !!user); }, [leaving, user]);
  if (!loading && user && !leaving) return <Navigate to={state?.from || homeForRole(user.role)} replace />;
  return (
    <div className="auth">
      <header className={`auth-top${car === "bmw" ? " on-dark" : ""}`}>
        <Logo />
        <nav aria-label="Account"><Link className="auth-home" to="/"><Arrow back />Back to home</Link>{pathname === "/login" ? <Link className="btn line" to="/register" state={state}>Create account</Link> : <Link className="btn line" to="/login" state={state}>Sign in</Link>}</nav>
      </header>
      <AuthScene car={car} progress={progress} leaving={away} title={big} text={text} />
      <div className="auth-form"><div><h1 className="h2">{title}</h1>{children}</div>
        <footer className="auth-foot"><span>© {new Date().getFullYear()} GoCruze</span><Link to="/faq">Help and FAQ</Link><a href={`mailto:${CONTACT.email}`}>Email us</a><a href={TEL}>{CONTACT.phone}</a></footer>
      </div>
    </div>
  );
}

/* "Send a new code", at most once a minute like the server allows */
export function Resend({ send, startWaiting }) {
  const [wait, setWait] = useCountdown(startWaiting ? 60 : 0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const click = async () => {
    setBusy(true);
    try {
      if ((await send()) === false) return;
      setNote("A new code is on its way. Check spam too.");
      setWait(60);
    } catch (err) {
      setNote(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <button type="button" className="linkish" disabled={busy || wait > 0} onClick={click}>{wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}</button>
      <p className="hint" role="status">{note}</p>
    </div>
  );
}
