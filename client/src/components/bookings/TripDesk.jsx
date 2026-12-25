import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import * as tripApi from "../../api/tripday.api.js";
import { CONTACT } from "../../config/app.js";
import { TEL, showDay, today } from "../../storefront/fleet.js";
import { Dialog, Sum } from "../../storefront/ui.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import { formatRupees, isStepped, ourPerson, paymentSummary } from "../../utils/format.js";
import { photoWarning, shrinkPhoto } from "../../utils/photo.js";
import useWhere, { placeNow } from "../trip/useWhere.js";
import { FUELS, HELP, agoText, farText, fuelFits, fuelName, fuelState, helpName, mapOf, metres, whenAt } from "../trip/words.js";

const day = (value) => String(value).slice(0, 10);

// A button that opens a small form in a box. onSend(values) must throw when it did not work.
export function Ask({ button, look = "btn line", title, text, send, fields, onSend }) {
  const [open, setOpen] = useState(false), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget, values = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError("");
    try {
      if ("image" in values) {
        if (!values.image?.size) throw new Error("Add a photo");
        values.image = await shrinkPhoto(values.image);
      }
      await onSend(values);
      form.reset();
      setOpen(false);
    } catch (err) { setError(err.response || err.isAxiosError ? getErrorMessage(err) : err.message); } finally { setBusy(false); }
  }
  return (
    <>
      <button type="button" className={look} onClick={() => { setError(""); setOpen(true); }}>{button}</button>
      <Dialog open={open} onClose={() => setOpen(false)} aria-label={title}>
        <h2 style={{ textAlign: "left" }}>{title}</h2>
        {text && <p style={{ textAlign: "left" }}>{text}</p>}
        <form className="stack" style={{ textAlign: "left" }} onSubmit={submit} noValidate>
          {open && fields}
          <p className="err" role="alert">{error}</p>
          <div className="row"><button type="submit" className="btn big" disabled={busy}>{busy ? "Please wait…" : send}</button><button type="button" className="btn big line" onClick={() => setOpen(false)}>Go back</button></div>
        </form>
      </Dialog>
    </>
  );
}
export const Km = ({ label = "What does the car meter show? (km)" }) => <label className="field"><span>{label}</span><input name="km" type="number" inputMode="decimal" min="0" step="any" placeholder="45210" /></label>;
// Shows the photo before it is sent, and warns when it is hard to read
export function Photo({ label, camera, help = "The numbers must be easy to read." }) {
  const [url, setUrl] = useState(""), [warning, setWarning] = useState("");
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const look = async (e) => { const file = e.target.files?.[0]; setWarning(""); setUrl(file ? URL.createObjectURL(file) : ""); if (file) setWarning(await photoWarning(file)); };
  return (
    <div className="photo-pick">
      <label className="field file"><span>{label}</span><input name="image" type="file" accept="image/*" onChange={look} {...(camera && { capture: "environment" })} /></label>
      {url ? <img src={url} alt="Your photo" /> : <p className="hint">{help}</p>}
      {url && <p className={warning ? "match bad" : "hint"} role="status">{warning || "Can you read it well? Then send it."}</p>}
    </div>
  );
}
// Our office could not read a photo: send a new one for the same number
const NewPhoto = ({ b, photo, onChange }) => <Ask button="Take a clearer photo" title="A clearer photo" text="Our office could not read the first one. The number stays the same." send="Send photo"
  fields={<Photo label="New photo" camera={photo.what === "meter"} />} onSend={async (v) => { await tripApi.sendNewPhoto(b._id, photo, v.image); toast.success("Photo sent"); await onChange?.(); }} />;

// The driver sees where I am, and I see where the driver is
function Location({ b }) {
  const { where, sharing, error, start, stop } = useWhere(b._id, !!b.shareLocation && !b.tripStartedAt), driver = where?.driver, me = where?.customer, name = ourPerson(b)?.name || (isStepped(b) ? "Our driver" : "Your driver");
  if (where && !where.live) return null;
  return (
    <div className="meter-box">
      <h4>{isStepped(b) ? "Where should we bring the car?" : "Meet your driver"}</h4>
      {where?.hereAt && <p><b>{name} is at the pickup place</b>, {agoText(where.hereAt, where.now)}.</p>}
      {sharing && !error && <p className="match ok">{me ? `You share your live location, sent ${agoText(me.at, where.now)}.` : "Finding where you are…"}</p>}
      <p>{!ourPerson(b) ? "We choose your driver soon." : driver ? <>{name} is {me ? <><b>{farText(metres(driver, me))}</b> away from you</> : "on the map"}, seen {agoText(driver.at, where.now)}.</> : `${name} does not share a location yet.`} {sharing ? "Keep this page open. Only your driver and our office see where you are." : "Share where you are, so your driver finds you easily."}</p>
      <p className="err" role="alert">{error}</p>
      <div className="row">
        {sharing ? <button type="button" className="btn line" onClick={stop}>Stop sharing</button> : <button type="button" className="btn" onClick={start}>Share my live location</button>}
        {driver && <a className="btn line" href={mapOf(driver)} target="_blank" rel="noreferrer">See driver on the map</a>}
      </div>
    </div>
  );
}

// Before the day of the trip: say already now that the driver may see where I am
function SharePlan({ b, onChange }) {
  const [busy, setBusy] = useState(false), on = !!b.shareLocation;
  async function change() {
    setBusy(true);
    try { await tripApi.planShare(b._id, !on); toast.success(on ? "Your location will not be shared" : "Saved"); } catch (err) { toast.error(getErrorMessage(err)); } finally { await onChange?.(); setBusy(false); }
  }
  return (
    <div className="meter-box">
      <h4>Share your live location</h4>
      <p>{on ? <><b>Yes, you share it on {showDay(b.startDate)}.</b> Open this page on that day, and your driver sees where you are.</> : `Your driver finds you easily when you share where you are on ${showDay(b.startDate)}. Nobody sees it before that day.`}</p>
      <div className="row"><button type="button" className={on ? "btn line" : "btn"} disabled={busy} onClick={change}>{busy ? "Please wait…" : on ? "Do not share" : "Share on my trip day"}</button></div>
    </div>
  );
}

// Sharing the live location: on the day itself, or a promise for that day. Also on the page right after booking.
export function ShareLocation({ b, onChange }) {
  const now = today();
  if (b.status !== "confirmed" || !(b.drivingOption === "driver" || (isStepped(b) && !b.tripStartedAt)) || b.finishAskedAt || now > day(b.endDate)) return null;
  return now >= day(b.startDate) ? <Location b={b} /> : <SharePlan b={b} onChange={onChange} />;
}

// Before the ride: whose photo is missing, and what the office says
function startText(b) {
  const all = b.proofs || [], has = (by) => all.some((p) => p.by === by && p.when === "start");
  if (b.startOkAt) return ["ok", "Our office checked both photos. Your ride can start."];
  if (!has("customer")) return ["bad", b.startNoteFor?.includes("customer") ? `Please send your photo again: ${b.startNote}` : "Are you all in the car? Add your photo of the meter, then our office lets the ride start."];
  return ["ok", has("driver") ? "Both photos are there. Our office checks them now." : "Your photo is sent. Now your driver sends one too."];
}

// Photos of the car meter from both sides
function MeterProof({ b, onChange }) {
  const all = b.proofs || [], mine = all.filter((p) => p.by === "customer"), has = (when) => mine.some((p) => p.when === when);
  const now = today(), live = b.status === "confirmed" && now >= day(b.startDate) && now <= day(b.endDate), self = isStepped(b);
  const next = self ? null : live && !mine.length ? "start" : !has("end") && (b.drivingOption !== "driver" || b.tripStartedAt) && now >= day(b.startDate) && (live || b.status === "completed" || b.finishAskedAt) && now <= day(new Date(new Date(b.returnedOn || b.tripEndedAt || b.endDate).getTime() + 86400000).toISOString()) ? "end" : null;
  if (!all.length && !next) return null;
  return (
    <div className="meter-box">
      <h4>Meter photos</h4>
      <p>{self ? "Both photos stay here, so everybody can see the numbers." : b.driverId ? "You and your driver both take a photo of the meter at the start. Add one at the end too, so both sides have proof." : "Take a photo of the car meter at the start and at the end. It is your proof."}</p>
      {b.driverId && live && !b.tripStartedAt && <p className={`match ${startText(b)[0]}`} role="status">{startText(b)[1]}</p>}
      {all.length > 0 && <div className="meter-pics">{all.map((p) => <a key={p.by + p.at} href={p.image.url} target="_blank" rel="noreferrer"><img src={p.image.url} alt={`Meter photo, ${p.km} km`} loading="lazy" />{{ customer: "You", office: "Our office" }[p.by] || (self ? b.deliverId?.name || "Our driver" : "Driver")}, {p.when}: <b>{p.km} km</b><span className="hint" style={{ display: "block" }}>{whenAt(p.at)}</span></a>)}</div>}
      {mine.filter((p) => p.askNew).map((p) => <div key={p.at}><p className="match bad">We cannot read your photo of {p.km} km.</p><div className="row"><NewPhoto b={b} photo={{ what: "meter", key: p.at }} onChange={onChange} /></div></div>)}
      {b.match && <p className={`match ${b.match.same || b.match.checked ? "ok" : "bad"}`}>{b.match.same ? "Your number and the number of your driver fit together." : b.match.checked ? "Our office checked the difference." : `Your number and the number of your driver are ${b.match.apart} km apart. Our office checks it.`}</p>}
      {next && <div className="row"><Ask key={next} button={next === "start" ? "Add start photo" : "Add end photo"} title={next === "start" ? "Meter at the start" : "Meter at the end"} text="You cannot change it later." send="Save"
        fields={<><Km /><Photo label="Photo of the meter" camera /></>}
        onSend={async (v) => { await tripApi.addMeterPhoto(b._id, { when: next, ...v }); toast.success("Photo saved"); await onChange?.(); }} /></div>}
    </div>
  );
}

// Fuel. The customer pays, and with our driver both send a photo of the same bill.
function Fuel({ b, onChange }) {
  const [busy, setBusy] = useState("");
  const bills = b.fuel || [], waits = b.fuelWaits || [], driven = b.drivingOption === "driver";
  const ask = (props, pair) => <Ask title="Fuel bill" send="Send bill" {...props}
    fields={<>
      <label className="field"><span>Fuel</span><select name="fuel" defaultValue="petrol">{FUELS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</select></label>
      <label className="field"><span>Amount on the bill (₹)</span><input name="amount" type="number" inputMode="decimal" min="1" step="any" placeholder="1500" /></label>
      <label className="field"><span>How do you want this money back?</span><select name="want" defaultValue="rent"><option value="rent">Cut it from my rent</option><option value="back">Give me the money back</option></select></label>
      {!driven && <Km label="Car meter now, km (you can leave this empty)" />}
      <Photo label="Photo of the bill" help="The amount must be easy to read." />
    </>}
    onSend={async (v) => { await tripApi.addFuel(b._id, { ...v, pair }); toast.success(driven && !pair ? "Sent. Now your driver sends the same bill." : "Bill sent to our office"); await onChange?.(); }} />;
  if (!bills.length && (!b.fuelOpen || (isStepped(b) && !b.tripStartedAt))) return null;
  async function drop(f) {
    setBusy(f._id);
    try { await tripApi.removeFuel(b._id, f._id); toast.success("Bill removed"); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(""); await onChange?.(); }
  }
  return (
    <div className="meter-box">
      <h4>Fuel bills</h4>
      <p>{driven ? "You pay for the fuel, not the driver. Then you both take a photo of the same bill. When both are the same, our office accepts it and you get the money back or it is cut from your rent." : "You pay for the fuel and send the bill. If our office accepts it, you get the money back or it is cut from your rent."} Only fuel is paid back. You pay food, hotel and other bills yourself{driven ? ", also for your driver" : ""}.</p>
      {b.fuelOpen && waits.map((w) => <div key={w.pair} className="fuel-wait"><p><b>Your driver sent a fuel bill.</b> Take a photo of the same bill too.</p><div className="row">{ask({ button: "Add my photo", look: "btn", text: "Write the amount you see on the bill." }, w.pair)}</div></div>)}
      {bills.length > 0 && <ul className="bills">{bills.map((f) => {
        const [look, words] = fuelState(f);
        return <li key={f._id}><a href={f.image.url} target="_blank" rel="noreferrer"><img src={f.image.url} alt="Photo of the bill" loading="lazy" /></a><div><b>{formatRupees(f.amountPaise)}</b> {fuelName(f.fuel)}<span className={`hint ${look}`}>{f.askNew ? "We cannot read the photo" : words}{f.answer && `: ${f.answer}`}</span>{f.wrotePaise > 0 && <span className="hint">You wrote {formatRupees(f.wrotePaise)}. Our office took the amount of the driver.</span>}{f.other && !f.wrotePaise && <span className={`hint ${f.other.same ? "verified" : "rejected"}`}>{fuelFits(f, "driver")}</span>}{f.status === "pending" && f.want && <span className="hint">You want: {f.want === "rent" ? "cut from the rent" : "money back"}</span>}{f.askNew && <NewPhoto b={b} photo={{ what: "fuel", key: f._id }} onChange={onChange} />}</div>{f.status === "pending" && !f.other && <button type="button" className="linkish" disabled={busy === f._id} onClick={() => drop(f)}>Remove</button>}</li>;
      })}</ul>}
      {b.fuelOpen && (!isStepped(b) || b.tripStartedAt) && <div className="row">{ask({ button: waits.length ? "Add another bill" : "Add fuel bill", text: driven ? "Your driver then sends a photo of the same bill." : undefined })}</div>}
    </div>
  );
}

// What the trip costs, what fuel changes, and who gives money to whom at the end
function Money({ b }) {
  const bills = b.fuel || [], asked = b.finishAskedAt || (isStepped(b) && b.agreedAt) || b.status === "completed";
  if (!bills.length && !asked) return null;
  const sum = paymentSummary(b), add = (test) => bills.filter(test).reduce((n, f) => n + f.amountPaise, 0), given = add((f) => ["cash", "online"].includes(f.settle)), open = add((f) => f.status === "pending");
  const guess = b.pricingType === "perKm" && (b.finalPaise ?? null) === null;
  return (
    <div className="meter-box">
      <h4>Money for this trip</h4>
      <Sum rows={[
        [guess ? "Trip price, estimate" : "Trip price", formatRupees(sum.total)],
        sum.fuel > 0 && ["Fuel you paid, cut from the rent", `−\u00a0${formatRupees(sum.fuel)}`],
        sum.paid > 0 && ["You paid already", `−\u00a0${formatRupees(sum.paid)}`],
        [sum.back > 0 ? "You get back" : "You still pay", formatRupees(sum.back || sum.balance), true],
      ]} />
      {given > 0 && <p>Fuel money we gave back to you: <b>{formatRupees(given)}</b>.</p>}
      {open > 0 && <p>Fuel bills our office still checks: <b>{formatRupees(open)}</b>. If it is fine, you get it back or your rent gets lower.</p>}
    </div>
  );
}

function Help({ b }) {
  const [calls, setCalls] = useState([]);
  const load = useCallback(() => tripApi.getHelp(b._id).then((r) => setCalls(r.items)).catch(() => {}), [b._id]);
  useEffect(() => { load(); window.addEventListener("notified", load); return () => window.removeEventListener("notified", load); }, [load]);
  const last = calls[0];
  return (
    <div className="meter-box">
      <h4>Need help?</h4>
      <p>{!last ? "Our office hears it at once." : last.open ? <><b>Our office knows: {helpName(last.kind).toLowerCase()}.</b> We will contact you.</> : <><b>Solved.</b> {last.answer || "Press Help again if you still need us."}</>}</p>
      <div className="row">
        <Ask button={last?.open ? "Change my message" : "Help"} look="btn" title="What happened?" text="Is somebody hurt? Call 112 first." send="Send to the office"
          fields={<>
            <label className="field"><span>Problem</span><select name="kind" defaultValue="breakdown">{HELP.map((h) => <option key={h.value} value={h.value}>{h.label}</option>)}</select></label>
            <label className="field"><span>Tell us more (you can leave this empty)</span><textarea name="text" rows={3} maxLength={300} /></label>
            <label className="tick"><input type="checkbox" name="place" defaultChecked /> <span>Send where I am</span></label>
          </>}
          onSend={async ({ kind, text, place }) => { await tripApi.askHelp(b._id, { kind, text, ...(place && (await placeNow())) }); toast.success("Our office was told"); await load(); }} />
        <a className="btn line" href={TEL}>Call {CONTACT.phone}</a>
      </div>
    </div>
  );
}

// Everything the customer needs during a trip: driver on the map, meter photos, fuel bills and help
export default function TripDesk({ booking: b, onChange }) {
  if (b.status === "cancelled") return null;
  const live = b.status === "confirmed", started = today() >= day(b.startDate), onDays = live && started && today() <= day(b.endDate);
  const driven = b.drivingOption === "driver", self = isStepped(b);
  if (live && !started) return (
    <>
      {(driven || self) && <div className="desk"><ShareLocation b={b} onChange={onChange} /></div>}
      <p className="hint desk-note">From {showDay(b.startDate)} {self ? "we bring the car. Then you can add fuel bills and ask for help here." : "you can also add meter photos and fuel bills, and ask for help here."}</p>
    </>
  );
  return (
    <div className="desk">
      {onDays && <ShareLocation b={b} />}
      <MeterProof b={b} onChange={onChange} />
      <Fuel b={b} onChange={onChange} />
      <Money b={b} />
      {live && <Help b={b} />}
    </div>
  );
}
