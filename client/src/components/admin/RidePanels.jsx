import { useState } from "react";
import { Check, CheckCircle2, Circle, Key, X } from "lucide-react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import { Panel, showDateTime } from "./Detail.jsx";
import Button from "../ui/Button.jsx";
import Choice from "../ui/Choice.jsx";
import Input from "../ui/Input.jsx";
import { isStepped, startPhotos } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

function Photo({ who, proof: p }) {
  if (!p) return <div className="grid aspect-[4/3] place-content-center rounded-xl border-2 border-dashed border-stone-300 p-2 text-center text-sm text-stone-600"><b className="text-stone-900">{who}</b>Not sent yet</div>;
  return <a href={p.image.url} target="_blank" rel="noreferrer" className="block text-sm text-stone-600"><img src={p.image.url} alt={`Meter photo of the ${who.toLowerCase()}, ${p.km} km`} className="mb-2 aspect-[4/3] w-full rounded-xl bg-stone-100 object-cover" /><b className="block font-display text-2xl leading-none text-stone-900 tabular-nums">{p.km} km</b>{who}, {showDateTime(p.at)}</a>;
}

// Admin, before the ride: look at both start photos and the numbers. The driver can clock in only after OK.
export function StartPanel({ booking: b, onChange, children, className }) {
  const [no, setNo] = useState(false), [who, setWho] = useState("driver"), [note, setNote] = useState(""), [busy, setBusy] = useState("");
  const { driver, customer } = startPhotos(b), both = !!driver && !!customer, apart = both ? Math.round(Math.abs(driver.km - customer.km) * 10) / 10 : 0;
  const waits = driver?.askNew || customer?.askNew;
  async function send(body, key) {
    setBusy(key);
    try { await bookingApi.checkStart(b._id, body); toast.success(body.ok ? "The driver can start now" : "They were asked to send it again"); setNo(false); setNote(""); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(""); onChange(); }
  }
  return (
    <Panel title="Check the start photos" className={className}>
      <p className="text-base text-stone-900">{b.startOkAt ? `You said OK on ${showDateTime(b.startOkAt)}. The trip starts when ${b.driverId.name} clocks in.` : both ? "Look at both photos and the numbers. The driver can start only after your OK." : `Before the ride, ${b.driverId.name} and the customer both send a photo of the car meter. You check them here.`}</p>
      <div className="mt-4 grid max-w-xl grid-cols-2 gap-3"><Photo who="Driver" proof={driver} /><Photo who="Customer" proof={customer} /></div>
      {both && !b.startOkAt && <p className={`mt-4 rounded-xl px-4 py-3 text-sm font-bold ${apart > 5 ? "bg-red-100 text-red-900" : "bg-emerald-100 text-emerald-900"}`}>{apart > 5 ? `The numbers are ${apart} km apart. One of them is wrong.` : apart ? `The numbers fit, only ${apart} km apart.` : "Both numbers are the same."}</p>}
      {waits && <p className="mt-3 rounded-xl bg-amber-200 px-4 py-3 text-sm font-bold text-stone-900">You asked for a clearer photo. Please wait for it.</p>}
      {!b.startOkAt && (no ? (
        <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); send({ ok: false, who, note }, "no"); }}>
          <Choice label="Who has to send it again?" value={who} onChange={setWho} options={[driver && { value: "driver", label: "Driver" }, customer && { value: "customer", label: "Customer" }, both && { value: "both", label: "Both" }].filter(Boolean)} />
          <Input label="What is wrong?" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="The number is not the one in the photo" />
          <div className="flex gap-2.5"><Button variant="secondary" onClick={() => setNo(false)}>Back</Button><Button type="submit" loading={busy === "no"}>Ask again</Button></div>
        </form>
      ) : (driver || customer) && (
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          {both && <Button size="lg" loading={busy === "yes"} disabled={!!busy || !!waits} onClick={() => send({ ok: true }, "yes")}><Check className="size-5" aria-hidden="true" /> OK, the ride can start</Button>}
          <Button size="lg" variant="secondary" disabled={!!busy} onClick={() => { setWho(driver ? "driver" : "customer"); setNo(true); }}><X className="size-5" aria-hidden="true" /> Not right</Button>
        </div>
      ))}
      {children && <div className="mt-4 border-t border-stone-200 pt-4">{children}</div>}
    </Panel>
  );
}

// Admin, after both agreed: the car, the money and the key. The list comes from the server, which also refuses the last button when something is open.
export function HandoverPanel({ booking: b, onChange, children, className }) {
  const self = isStepped(b), [busy, setBusy] = useState(false), todo = b.todo || [], ready = todo.length > 0 && todo.every((t) => t.done);
  async function complete() {
    setBusy(true);
    try { await bookingApi.completeRide(b._id); toast.success("Ride completed. The bill is ready."); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); onChange(); }
  }
  return (
    <Panel title={self ? "The car is back" : "The car comes back"} className={className}>
      <p className="text-base text-stone-900">{self ? `The customer drove ${b.actualKm} km.` : "You and the customer agreed that the trip is finished."} When everything below is done, take the key and complete the ride.</p>
      <ul className="mt-3 divide-y divide-stone-200 rounded-2xl bg-stone-100 px-4 text-sm">
        {todo.map((t) => <li key={t.key} className="flex items-center gap-3 py-3 font-bold text-stone-900">{t.done ? <CheckCircle2 className="size-5 shrink-0 text-emerald-700" aria-label="Done" /> : <Circle className="size-5 shrink-0 text-stone-500" aria-label="Open" />}<span className="min-w-0">{t.text}</span></li>)}
      </ul>
      {b.carCheck && <p className={`mt-3 rounded-xl px-4 py-3 text-sm break-words text-stone-900 ${b.carCheck.ok ? "bg-emerald-100" : "bg-red-100"}`}><b>{self ? "You wrote" : b.driverId?.name || "The driver"}: {b.carCheck.ok ? "the car is fine." : "there is a problem."}</b> {b.carCheck.note}</p>}
      {b.carAnswer && <p className={`mt-2 rounded-xl px-4 py-3 text-sm break-words text-stone-900 ${b.carAnswer.agree ? "bg-emerald-100" : "bg-red-100"}`}><b>{b.userId?.name || "The customer"} {b.carAnswer.agree ? "agrees." : "does not agree."}</b> {b.carAnswer.note}</p>}
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        <Button size="lg" loading={busy} disabled={!ready} onClick={complete}><Key className="size-5" aria-hidden="true" /> I have the key, complete the ride</Button>
        {children}
      </div>
    </Panel>
  );
}
