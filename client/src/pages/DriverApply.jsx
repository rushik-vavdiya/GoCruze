import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as driverApi from "../api/driver.api.js";
import { ROLES } from "../config/roles.js";
import { useAuth } from "../context/AuthContext.js";
import { today, useFleet, useTitle } from "../storefront/fleet.js";
import { Done, Field, FileDrop, Submit, useForm } from "../storefront/forms.jsx";
import { PageHero } from "../storefront/scenes.jsx";
import { LoadError } from "../storefront/ui.jsx";
import { getErrorMessage } from "../utils/errors.js";
import { photo as photoUrl } from "../storefront/photos.js";

const PERKS = [["Daily pay and allowance", "Earn a fixed day rate plus a daily allowance on every trip."], ["You pick the days", "Mark yourself available only when it suits you."], ["Paid on time", "Earnings reach your account every week."], ["Insured trips", "Every trip is covered from pickup to drop-off."]];
const STEPS = ["Fill in your licence details", "Upload a photo or PDF of your licence", "We verify it, usually within 2 days"];

function Form({ again, onSent }) {
  const { locations } = useFleet();
  const [file, setFile] = useState(null);
  const f = useForm({ licenceNumber: "", licenceExpiry: "", experienceYears: "", locationId: "", file: "" }, {
    licenceNumber: (v) => (v.trim().length < 5 ? "Enter your licence number" : ""),
    licenceExpiry: (v) => (!v ? "Enter the expiry date" : v <= today() ? "Your licence has expired" : ""),
    experienceYears: (v) => (v === "" || (+v >= 0 && +v <= 60) ? "" : "Between 0 and 60 years"),
    locationId: (v) => (v ? "" : "Choose a location"),
    file: (v) => (v ? "" : "Upload your licence"),
  });
  const submit = f.submit(async (v) => {
    const body = new FormData();
    for (const k of ["licenceNumber", "licenceExpiry", "locationId", "experienceYears"]) if (v[k] !== "") body.append(k, v[k]);
    body.append("file", file);
    await driverApi.applyAsDriver(body);
    onSent();
  });
  return (
    <form className="stack" id="apply" ref={f.form} onSubmit={submit} noValidate>
      <h2>{again ? "Apply again" : "Driver application"}</h2>
      <div className="two">
        <Field all label="Licence number" autoComplete="off" placeholder="KA0120230001234" {...f.bind("licenceNumber")} />
        <Field label="Licence expiry" type="date" min={today()} {...f.bind("licenceExpiry")} />
        <Field label="Years of experience" type="number" min="0" max="60" inputMode="numeric" {...f.bind("experienceYears")} />
      </div>
      <Field as="select" label="Base location" {...f.bind("locationId")}><option value="">Choose where you will work from</option>{locations.map((l) => <option key={l._id} value={l._id}>{l.name}</option>)}</Field>
      <FileDrop name="file" file={f.values.file} hint="Your driving licence. JPG, PNG, WEBP or PDF, up to 5 MB" error={f.errors.file} onPick={(picked, wrong) => { setFile(picked); f.set("file", picked?.name || ""); if (wrong) f.setErrors((e) => ({ ...e, file: wrong })); }} />
      <Submit busy={f.busy} failed={f.failed}>Submit application</Submit>
      <p className="hint">By applying you agree that we may verify your documents.</p>
    </form>
  );
}

// What the visitor sees in the panel: sign in first, the form, or the state of their application
function Panel() {
  const { user, loading } = useAuth();
  const [mine, setMine] = useState(undefined); // undefined: not known yet, null: never applied
  const [error, setError] = useState("");
  const [justSent, setJustSent] = useState(false);
  const canApply = user && user.role !== ROLES.ADMIN;

  const load = useCallback(async () => {
    setError("");
    try {
      setMine((await driverApi.getMyApplication()).driver || null);
    } catch (err) {
      if (err.response?.status === 404) setMine(null); else setError(getErrorMessage(err));
    }
  }, []);
  useEffect(() => { if (canApply) load(); }, [canApply, load]);

  if (user && !canApply) return <><h2>Driver application</h2><p className="lead">You are signed in as an admin. Review applications in the admin panel.</p><Link className="btn big" style={{ marginTop: "1.2rem" }} to="/admin/drivers">Open drivers</Link></>;
  if (!user && !loading) return <><h2>Driver application</h2><p className="lead">Sign in first, so we can link your licence to your account and show you the result here.</p><div className="row" style={{ marginTop: "1.4rem" }}><Link className="btn big" to="/login" state={{ from: "/drive" }}>Sign in to apply</Link><Link className="btn big line" to="/register" state={{ from: "/drive" }}>Create an account</Link></div></>;
  if (error) return <LoadError title="Could not load your application" text={error} retry={load} />;
  if (mine === undefined) return <div className="wait" role="status" aria-label="Loading" />;

  const sent = async () => { await load(); setJustSent(true); };
  if (mine?.verification === "verified") return <><span className="state">Verified</span><h2 style={{ marginTop: ".8rem" }}>You are a verified driver</h2><p className="lead">Your licence {mine.licenceNumber} is verified. You are ready to take trips.</p>{user.role === ROLES.DRIVER && <Link className="btn big" style={{ marginTop: "1.2rem" }} to="/driver">Open your driver panel</Link>}</>;
  if (mine && mine.verification !== "rejected") {
    const text = <>We check your licence, usually within 2 days. You can start taking trips once it is verified.</>;
    return justSent ? <Done title="Application under review" text={text}><Link className="btn big" to="/">Back to home</Link></Done>
      : <><span className="state wait">Under review</span><h2 style={{ marginTop: ".8rem" }}>Application under review</h2><p className="lead">{text}</p><p className="hint">Licence {mine.licenceNumber}</p></>;
  }
  return <>{mine && <p className="demo" style={{ marginBottom: "1.4rem" }}><b>Application not approved.</b> {mine.rejectReason || "Please check your details and apply again."}</p>}<Form again={!!mine} onSent={sent} /></>;
}

export default function DriverApply() {
  useTitle("Drive with us");
  return (
    <>
      <PageHero car="eclass" photo={photoUrl("drive-hills")} at="50% 70%">
        <h1>Get paid to drive people where they’re going</h1>
        <p className="lead">Apply in five minutes. Once your licence is verified you can start taking trips.</p>
        <div className="row"><a className="btn big" href="#applyBox">Start your application</a></div>
      </PageHero>
      <section className="wrap gap end join">
        <div><h2>Work that fits around your life</h2>
          <ul className="perks">{PERKS.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ul>
          <ol className="num">{STEPS.map((s) => <li key={s}>{s}</li>)}</ol></div>
        <div className="panel" id="applyBox"><Panel /></div>
      </section>
    </>
  );
}
