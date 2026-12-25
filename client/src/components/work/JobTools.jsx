import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Fuel, LifeBuoy, MapPin, Navigation, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as tripApi from "../../api/tripday.api.js";
import { getErrorMessage } from "../../utils/errors.js";
import { formatRupees } from "../../utils/format.js";
import { photoWarning, shrinkPhoto } from "../../utils/photo.js";
import StatusBadge from "../admin/StatusBadge.jsx";
import Button from "../ui/Button.jsx";
import Choice from "../ui/Choice.jsx";
import Input from "../ui/Input.jsx";
import useWhere, { placeNow } from "../trip/useWhere.js";
import { FUELS, HELP, agoText, farText, fuelFits, fuelName, fuelState, helpName, metres, wayTo } from "../trip/words.js";

const box = "mt-4 rounded-2xl bg-stone-100 p-4 text-stone-900";
const link = "inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] border-2 border-stone-900 bg-white px-4 pt-0.5 text-sm font-bold transition-colors hover:bg-stone-900 hover:text-white";
const words = (err) => (err.response || err.isAxiosError ? getErrorMessage(err) : err.message);

// Big camera button with a small preview. onPick(file) gets the photo, already made small.
export function PhotoPick({ label, file, onPick, camera, error }) {
  const [busy, setBusy] = useState(false), [wrong, setWrong] = useState(""), [url, setUrl] = useState(""), [warning, setWarning] = useState("");
  const latest = useRef(onPick);
  latest.current = onPick;
  useEffect(() => { if (!file) { setWarning(""); return setUrl(""); } const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u); }, [file]);
  async function pick(e) {
    const chosen = e.target.files?.[0];
    e.target.value = "";
    if (!chosen) return;
    setBusy(true);
    setWrong("");
    try { setWarning(await photoWarning(chosen)); latest.current(await shrinkPhoto(chosen)); } catch (err) { setWrong(err.message); } finally { setBusy(false); }
  }
  return (
    <div>
      <label className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-[10px] border-2 border-dashed bg-white p-2.5 text-base font-bold text-stone-900 has-focus-visible:outline-3 has-focus-visible:outline-blue-600 ${error || wrong ? "border-red-700" : "border-stone-900"}`}>
        {url ? <img src={url} alt="Your photo" className="size-14 rounded-lg object-cover" /> : <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-stone-900 text-amber-400"><Camera className="size-6" aria-hidden="true" /></span>}
        <span>{busy ? "Please wait…" : file ? "Photo added. Tap to change it" : label}</span>
        <input type="file" accept="image/*" {...(camera && { capture: "environment" })} className="sr-only" onChange={pick} />
      </label>
      {url && warning && <p role="status" className="mt-2 rounded-xl bg-amber-200 px-4 py-3 text-sm font-bold text-stone-900">{warning}</p>}
      {url && !warning && <a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4">Look at it big. Can you read it?</a>}
      {(wrong || error) && <p role="alert" className="mt-1 text-sm font-bold text-red-700">{wrong || error}</p>}
    </div>
  );
}

// The office could not read a photo of this driver
function NewPhoto({ job, photo, text, onChange }) {
  const [image, setImage] = useState(null), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    try { await tripApi.sendNewPhoto(job._id, photo, image); toast.success("Photo sent"); onChange(); } catch (err) { setError(words(err)); } finally { setBusy(false); }
  }
  return (
    <section className="mt-4 rounded-2xl bg-amber-200 p-4 text-stone-900">
      <h3 className="text-lg">Please take a clearer photo</h3>
      <p className="mt-1 mb-3 text-sm">The office cannot read the photo of {text}. The number stays the same.</p>
      <PhotoPick label="Take a new photo" file={image} error={error} onPick={(f) => { setImage(f); setError(""); }} />
      {image && <Button size="lg" className="mt-3 w-full" loading={busy} onClick={send}>Send photo</Button>}
    </section>
  );
}

// Where is the customer, and "I am here"
function Meet({ job }) {
  const { where, sharing, error, start, stop, setWhere } = useWhere(job._id), [busy, setBusy] = useState(false);
  if (!where?.live) return null;
  const { customer, driver } = where;
  async function here() {
    setBusy(true);
    try { setWhere(await tripApi.iAmHere(job._id)); toast.success("The customer was told"); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  }
  return (
    <section className={box}>
      <h3 className="text-lg">Go to the customer</h3>
      <p className="mt-1 text-sm">{customer ? <>{job.customer.name} is {driver ? <><b>{farText(metres(customer, driver))}</b> away</> : "on the map"}, seen {agoText(customer.at, where.now)}.</> : job.willShare ? `${job.customer.name} wants to share the location. You see it here when they open the trip.` : `${job.customer.name} does not share a location yet.`} {sharing && "The customer sees where you are while this page is open."}</p>
      {error && <p role="alert" className="mt-1 text-sm font-bold text-red-700">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2.5 *:grow">
        {customer && <a className={link} href={wayTo(customer)} target="_blank" rel="noreferrer"><Navigation className="size-5" aria-hidden="true" /> Way to the customer</a>}
        <Button variant={sharing ? "secondary" : "primary"} onClick={sharing ? stop : start}><MapPin className="size-5" aria-hidden="true" /> {sharing ? "Stop sharing" : "I am on my way"}</Button>
        <Button variant="secondary" loading={busy} onClick={here}>{where.hereAt ? `I am here (told ${agoText(where.hereAt, where.now)})` : "I am here"}</Button>
      </div>
    </section>
  );
}

// Fuel. The customer pays, the driver only sends a photo of the same bill, so the office can compare.
function FuelBills({ job, onChange }) {
  const [open, setOpen] = useState(""), [form, setForm] = useState({ fuel: "petrol", amount: "" }) /* open: "new", or the bill of the customer */, [image, setImage] = useState(null);
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const waits = job.fuelWaits || [];
  if (!job.fuel.length && !job.fuelOpen) return null;
  const put = (key) => (e) => { setForm((f) => ({ ...f, [key]: e.target.value })); setError(""); };
  async function send(e) {
    e.preventDefault();
    if (!form.amount) return setError("Enter the amount");
    if (!image) return setError("Add a photo of the bill");
    setBusy(true);
    try {
      await tripApi.addFuel(job._id, { ...form, image, pair: open === "new" ? "" : open });
      toast.success(open === "new" ? "Sent. Now the customer sends the same bill." : "Bill sent to the office");
      setOpen(""); setImage(null); setForm({ fuel: "petrol", amount: "" });
      onChange();
    } catch (err) { setError(words(err)); } finally { setBusy(false); }
  }
  async function drop(f) {
    if (!window.confirm(`Remove this bill of ${formatRupees(f.amountPaise)}?`)) return;
    try { await tripApi.removeFuel(job._id, f._id); toast.success("Bill removed"); } catch (err) { toast.error(getErrorMessage(err)); }
    onChange();
  }
  return (
    <section className={box}>
      <h3 className="text-lg">Fuel bills</h3>
      <p className="mt-1 text-sm">The customer pays for the fuel, you do not. You both take a photo of the same bill, and the office compares.</p>
      {!open && job.fuelOpen && waits.map((w) => <div key={w.pair} className="mt-3 rounded-xl bg-amber-200 p-3"><p className="text-sm font-bold">The customer sent a fuel bill. Take a photo of the same bill too.</p><Button variant="accent" className="mt-3 w-full" onClick={() => setOpen(w.pair)}><Camera className="size-5" aria-hidden="true" /> Add my photo</Button></div>)}
      {job.fuel.length > 0 && (
        <ul className="mt-2 divide-y divide-stone-300 text-sm">
          {job.fuel.map((f) => { const [look, text] = fuelState(f); return (
            <li key={f._id} className="flex items-center gap-3 py-2">
              <a href={f.image.url} target="_blank" rel="noreferrer"><img src={f.image.url} alt="Photo of the bill" className="size-12 rounded-lg object-cover" /></a>
              <div className="min-w-0 grow"><p className="font-bold">{formatRupees(f.amountPaise)}, {fuelName(f.fuel)}</p><StatusBadge status={look} label={text} />{f.other && <p className={f.other.same ? "text-emerald-800" : "font-bold text-red-700"}>{fuelFits(f, "customer")}</p>}{f.answer && <p className="break-words">{f.answer}</p>}</div>
              {f.status === "pending" && !f.other && <button type="button" onClick={() => drop(f)} aria-label="Remove bill" className="grid size-11 shrink-0 place-items-center rounded-lg text-stone-600 hover:bg-red-100 hover:text-red-700"><Trash2 className="size-5" aria-hidden="true" /></button>}
            </li>); })}
        </ul>
      )}
      {job.fuelOpen && (open ? (
        <form onSubmit={send} noValidate className="mt-3 space-y-4">
          <Choice label="What did you fill?" value={form.fuel} onChange={(fuel) => setForm((f) => ({ ...f, fuel }))} options={FUELS} />
          <Input label="Amount on the bill (₹)" type="number" inputMode="decimal" min="1" step="any" value={form.amount} onChange={put("amount")} placeholder="1500" />
          <PhotoPick label="Photo of the bill" file={image} onPick={(f) => { setImage(f); setError(""); }} />
          {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
          <div className="flex gap-2.5"><Button variant="secondary" size="lg" onClick={() => { setOpen(""); setError(""); }}>Back</Button><Button type="submit" size="lg" className="flex-1" loading={busy}>Send bill</Button></div>
        </form>
      ) : (
        <Button variant="secondary" className="mt-3 w-full" onClick={() => setOpen("new")}><Fuel className="size-5" aria-hidden="true" /> {waits.length ? "Add another bill" : "Add fuel bill"}</Button>
      ))}
    </section>
  );
}

function HelpButton({ job }) {
  const [calls, setCalls] = useState([]), [open, setOpen] = useState(false), [kind, setKind] = useState("breakdown"), [text, setText] = useState("");
  const [place, setPlace] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const load = useCallback(() => tripApi.getHelp(job._id).then((r) => setCalls(r.items)).catch(() => {}), [job._id]);
  useEffect(() => { load(); window.addEventListener("notified", load); return () => window.removeEventListener("notified", load); }, [load]);
  const last = calls[0];
  async function send(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try { await tripApi.askHelp(job._id, { kind, text, ...(place && (await placeNow())) }); toast.success("The office was told"); setOpen(false); setText(""); await load(); } catch (err) { setError(getErrorMessage(err)); } finally { setBusy(false); }
  }
  return (
    <section className={box}>
      <h3 className="text-lg">Need help?</h3>
      {last && <p className="mt-1 text-sm break-words">{last.open ? <><b>The office knows: {helpName(last.kind).toLowerCase()}.</b> They will contact you.</> : <><b>Solved.</b> {last.answer}</>}</p>}
      {open ? (
        <form onSubmit={send} className="mt-3 space-y-4">
          <p className="text-sm font-bold text-red-700">Is somebody hurt? Call <a href="tel:112" className="underline">112</a> first.</p>
          <Choice label="What happened?" value={kind} onChange={setKind} options={HELP} />
          <Input label="Tell us more (can be empty)" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} />
          <label className="flex min-h-11 items-center gap-3 text-sm font-bold"><input type="checkbox" className="size-5 accent-stone-900" checked={place} onChange={(e) => setPlace(e.target.checked)} /> Send where I am</label>
          {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
          <div className="flex gap-2.5"><Button variant="secondary" size="lg" onClick={() => setOpen(false)}>Back</Button><Button type="submit" size="lg" className="flex-1" loading={busy}>Send to the office</Button></div>
        </form>
      ) : <Button variant="danger" className="mt-3 w-full" onClick={() => setOpen(true)}><LifeBuoy className="size-5" aria-hidden="true" /> {last?.open ? "Change my message" : "Help"}</Button>}
    </section>
  );
}

// Everything the driver needs during a job, below the job card
export default function JobTools({ job, onChange }) {
  const live = job.status === "confirmed";
  return (
    <>
      {job.proofs.filter((p) => p.by === "driver" && p.askNew).map((p) => <NewPhoto key={p.at} job={job} photo={{ what: "meter", key: p.at }} text={`the meter at ${p.km} km`} onChange={onChange} />)}
      {job.fuel.filter((f) => f.askNew).map((f) => <NewPhoto key={f._id} job={job} photo={{ what: "fuel", key: f._id }} text={`your fuel bill of ${formatRupees(f.amountPaise)}`} onChange={onChange} />)}
      {live && job.today && !job.finish && <Meet job={job} />}
      {job.match && <p className={`mt-4 rounded-2xl p-4 text-sm font-bold text-stone-900 ${job.match.same || job.match.checked ? "bg-emerald-100" : "bg-amber-200"}`}>{job.match.same ? "Meter: your number and the number of the customer fit together." : job.match.checked ? "Meter: the office checked the difference." : `Meter: you and the customer are ${job.match.apart} km apart. The office checks it.`}</p>}
      <FuelBills job={job} onChange={onChange} />
      {live && <HelpButton job={job} />}
    </>
  );
}
