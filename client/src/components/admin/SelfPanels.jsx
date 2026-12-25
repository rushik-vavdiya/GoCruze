import { useState } from "react";
import { Camera, Check, FileText, X } from "lucide-react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import { Panel, showDateTime } from "./Detail.jsx";
import Reasons, { documentReasons } from "./Reasons.jsx";
import StatusBadge from "./StatusBadge.jsx";
import Button from "../ui/Button.jsx";
import Choice from "../ui/Choice.jsx";
import Input from "../ui/Input.jsx";
import { PhotoPick } from "../work/JobTools.jsx";
import { formatRupees } from "../../utils/format.js";
import { PAPERS } from "../../utils/papers.js";
import { getErrorMessage } from "../../utils/errors.js";
import { perKmPrice } from "../bookings/TripSummary.jsx";

const LOOK = { pending: ["pending", "Check it"], ok: ["verified", "Fine"], refused: ["rejected", "New photo asked"] };
const isPdf = (url = "") => /\.pdf($|\?)/i.test(url) || url.startsWith("data:application/pdf");

// Admin: the licence and the ID that came with this booking. OK confirms the booking.
export function PapersPanel({ booking: b, onChange, children, className }) {
  const [no, setNo] = useState(false), [which, setWhich] = useState("licence"), [note, setNote] = useState(""), [busy, setBusy] = useState("");
  const waits = PAPERS.some(([kind]) => b.papers[kind].state === "refused"), open = b.status === "confirmed" && !b.papersOkAt;
  async function send(body, key) {
    setBusy(key);
    try { await bookingApi.checkPapers(b._id, body); toast.success(body.ok ? "Booking confirmed. Now choose who brings the car." : "The customer was asked to send it again"); setNo(false); setNote(""); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(""); onChange(); }
  }
  return (
    <Panel title={open ? "Check the licence and the ID" : "Licence and ID"} className={className} description={open ? "The customer drives alone. Look at both, then confirm the booking." : b.papersOkAt ? `You said OK on ${showDateTime(b.papersOkAt)}.` : undefined}>
      <ul className="grid max-w-2xl grid-cols-2 gap-3 sm:gap-5">
        {PAPERS.map(([kind, title]) => {
          const p = b.papers[kind];
          return (
            <li key={kind}>
              <a href={p.image.url} target="_blank" rel="noreferrer" aria-label={`Open ${title}`} className="relative grid aspect-[16/10] place-items-center overflow-hidden rounded-xl bg-stone-100 text-stone-600">
                {isPdf(p.image.url) ? <span className="grid justify-items-center gap-1 text-sm font-bold"><FileText className="size-9" aria-hidden="true" /> Open PDF</span> : <img src={p.image.url} alt={title} className="absolute inset-0 size-full object-contain" />}
              </a>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><b className="text-sm text-stone-900">{title}</b><StatusBadge status={LOOK[p.state][0]} label={LOOK[p.state][1]} /></div>
              {p.note && <p className="mt-1 text-xs text-red-800">{p.note}</p>}
            </li>
          );
        })}
      </ul>
      {open && waits && <p className="mt-4 rounded-xl bg-amber-200 px-4 py-3 text-sm font-bold text-stone-900">You asked for a new photo. Please wait for it.</p>}
      {open && (no ? (
        <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); send({ ok: false, which, note }, "no"); }}>
          <Choice label="Which one is wrong?" value={which} onChange={setWhich} options={[...PAPERS.map(([value, label]) => ({ value, label })), { value: "both", label: "Both" }]} />
          <div><Reasons options={documentReasons} value={note} onPick={setNote} /><Input label="What is wrong?" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="The photo is not clear." /></div>
          <div className="flex gap-2.5"><Button variant="secondary" onClick={() => setNo(false)}>Back</Button><Button type="submit" loading={busy === "no"} disabled={note.trim().length < 2}>Ask again</Button></div>
        </form>
      ) : (
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          <Button size="lg" loading={busy === "yes"} disabled={!!busy || waits} onClick={() => send({ ok: true }, "yes")}><Check className="size-5" aria-hidden="true" /> Both are fine, confirm booking</Button>
          <Button size="lg" variant="secondary" disabled={!!busy} onClick={() => setNo(true)}><X className="size-5" aria-hidden="true" /> Not right</Button>
          {children}
        </div>
      ))}
    </Panel>
  );
}

// The meter with its photo, written by the office
function Meter({ start = "", button, photoLabel, optional, before, children, onSave, onCancel }) {
  const [km, setKm] = useState(start === null ? "" : String(start)), [photo, setPhoto] = useState(null), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (km === "") return setError("Enter what the car meter shows");
    if (!photo && !optional) return setError("Add a photo of the meter");
    setBusy(true);
    setError("");
    try { await onSave(km, photo); } catch (err) { setError(getErrorMessage(err)); setBusy(false); }
  }
  return (
    <form onSubmit={submit} noValidate className="mt-4 max-w-xl space-y-4">
      <Input label="What does the car meter show? (km)" type="number" inputMode="decimal" min="0" step="any" value={km} onChange={(e) => { setKm(e.target.value); setError(""); }} placeholder="45210" />
      {before?.(km)}
      <PhotoPick label={photoLabel || "Take a photo of the meter"} file={photo} camera onPick={(f) => { setPhoto(f); setError(""); }} />
      {children}
      {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
      <div className="flex flex-wrap gap-2.5">{onCancel && <Button variant="secondary" size="lg" onClick={onCancel}>Back</Button>}<Button type="submit" size="lg" loading={busy} className="flex-1 sm:flex-none">{button}</Button></div>
    </form>
  );
}

// Admin: the car is on its way to the customer, or the customer has it. The office can write the start meter itself, or correct it.
export function GivePanel({ booking: b, onChange, children, className }) {
  const [open, setOpen] = useState(false), given = !!b.tripStartedAt, who = b.deliverId?.name;
  const today = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10), now = String(b.startDate).slice(0, 10) <= today;
  return (
    <Panel title={given ? "The customer has the car" : "The car goes to the customer"} className={className}>
      <p className="text-base text-stone-900">{given ? `It was handed over on ${showDateTime(b.tripStartedAt)} at ${b.startOdometer} km. Compare the number with the photo below.`
        : who ? `${who} brings the car and sends a photo of the meter, on their own phone or on the phone of the customer. Then the trip starts by itself.` : "Choose who brings the car. This person hands it over with a photo of the meter, and leaves."}</p>
      {open ? <Meter button={given ? "Save new number" : "The customer has the car"} onCancel={() => setOpen(false)} onSave={async (km, photo) => { await bookingApi.handOver(b._id, km, photo); toast.success("Saved"); setOpen(false); onChange(); }} />
        : <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">{(given || now) && <Button size="lg" variant="secondary" onClick={() => setOpen(true)}><Camera className="size-5" aria-hidden="true" /> {given ? "Correct the start meter" : "I hand it over myself"}</Button>}{children}</div>}
    </Panel>
  );
}

// Admin: the car is back at the office. How is it, and what does the meter show? That makes the bill.
export function TakeBackPanel({ booking: b, onChange, onDone, className }) {
  const again = !!b.agreedAt, [ok, setOk] = useState(again ? String(b.carCheck?.ok) : "true"), [note, setNote] = useState(b.carCheck?.note || ""), perKm = b.pricingType === "perKm";
  const bill = (km) => {
    const n = Math.round((Number(km) - b.startOdometer) * 10) / 10;
    if (km === "") return <p className="text-sm text-stone-600">At the start it was {b.startOdometer} km.</p>;
    if (n < 0) return <p className="text-sm font-bold text-red-700">At the start it was {b.startOdometer} km. It cannot be lower now.</p>;
    return <p className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-stone-900">The customer drove <b>{n} km</b>.{perKm && <> The bill: <b>{formatRupees(perKmPrice(b, n).total)}</b>.</>}</p>;
  };
  return (
    <Panel title={again ? "Check the car again" : "Is the car back? Check it"} className={className}>
      <p className="text-base text-stone-900">{again ? "Correct what was wrong. Without a new photo the old one stays." : `${b.backAt ? "The customer is on the way to you. " : ""}Look at the car together with the customer, then write what the meter shows.`}</p>
      <Meter start={again ? b.endOdometer : ""} optional={again} photoLabel={again ? "Take a new photo of the meter (can be empty)" : undefined} button={again ? "Save" : "Save and make the bill"} before={bill} onCancel={again ? onDone : undefined}
        onSave={async (km, photo) => { await bookingApi.takeBack(b._id, { km, ok, note, image: photo }); toast.success(ok === "true" ? "Saved. Now take the money and the key." : "Saved. The customer is asked about the problem."); onDone?.(); onChange(); }}>
        <Choice label="How is the car?" value={ok} onChange={setOk} options={[{ value: "true", label: "Everything is fine" }, { value: "false", label: "There is a problem" }]} />
        <Input label={ok === "true" ? "Note (can be empty)" : "What is the problem?"} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={ok === "true" ? "Clean, half a tank" : "New scratch on the left door"} />
      </Meter>
    </Panel>
  );
}
