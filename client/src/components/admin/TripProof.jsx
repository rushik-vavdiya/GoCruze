import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, LifeBuoy, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import * as tripApi from "../../api/tripday.api.js";
import { Panel, showDateTime } from "./Detail.jsx";
import StatusBadge from "./StatusBadge.jsx";
import Button from "../ui/Button.jsx";
import Choice from "../ui/Choice.jsx";
import Input from "../ui/Input.jsx";
import { agoText, farText, fuelName, helpName, mapOf, metres } from "../trip/words.js";
import { formatRupees, isStepped, otherBill, ourPerson, paymentSummary, sameBill } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";
import { useLive } from "../../live/live.js";

// Admin: open calls for help. Without bookingId the ones of all bookings, for the home page.
export function HelpCalls({ bookingId, className = "" }) {
  const [items, setItems] = useState([]), [open, setOpen] = useState(""), [answer, setAnswer] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => (bookingId ? tripApi.getHelp(bookingId) : tripApi.getOpenHelp()).then((r) => setItems(r.items.filter((h) => h.open))).catch(() => {}), [bookingId]);
  useEffect(() => { load(); window.addEventListener("notified", load); return () => window.removeEventListener("notified", load); }, [load]);
  useLive(["bookings"], load);
  if (!items.length) return null;
  async function solve(e, h) {
    e.preventDefault();
    setBusy(true);
    try { await tripApi.solveHelp(h._id, answer); toast.success("Solved"); setOpen(""); setAnswer(""); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); load(); }
  }
  return (
    <section aria-label="Calls for help" className={`space-y-3 rounded-3xl bg-red-100 p-4 text-stone-900 sm:p-6 ${className}`}>
      <h2 className="flex items-center gap-2 text-2xl"><LifeBuoy className="size-6 text-red-700" aria-hidden="true" /> {items.length === 1 ? "Somebody needs help" : `${items.length} people need help`}</h2>
      {items.map((h) => (
        <article key={h._id} className="rounded-2xl bg-white p-4">
          <p className="font-bold">{helpName(h.kind)}, {h.userId?.name || "Account removed"} ({h.by})</p>
          <p className="text-sm break-words text-stone-600">{[h.bookingId?.carId?.displayName, showDateTime(h.updatedAt)].filter(Boolean).join(", ")}{h.text && <span className="block text-stone-900">“{h.text}”</span>}</p>
          {open === h._id ? (
            <form onSubmit={(e) => solve(e, h)} className="mt-3 space-y-3">
              <Input label="What do you tell them?" value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={300} placeholder="A new car is on the way" autoFocus />
              <div className="flex gap-2.5"><Button variant="secondary" onClick={() => setOpen("")}>Back</Button><Button type="submit" loading={busy}>Send and mark as solved</Button></div>
            </form>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-bold">
              <Button size="sm" onClick={() => { setAnswer(""); setOpen(h._id); }}>Solved</Button>
              {h.userId?.phone && <a href={`tel:${h.userId.phone}`} className="inline-flex min-h-11 items-center underline underline-offset-4">Call {h.userId.phone}</a>}
              {h.lat !== null && <a href={mapOf(h)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">See on the map</a>}
              {!bookingId && h.bookingId && <Link to={`/admin/bookings/${h.bookingId._id}`} className="inline-flex min-h-11 items-center underline underline-offset-4">Open booking</Link>}
            </div>
          )}
        </article>
      ))}
    </section>
  );
}

// Admin: where the customer and the driver are now
export function WherePanel({ booking, className }) {
  const [where, setWhere] = useState(null);
  useEffect(() => {
    const look = () => document.visibilityState === "visible" && tripApi.getWhere(booking._id).then(setWhere).catch(() => {});
    look();
    const timer = setInterval(look, 15000);
    return () => clearInterval(timer);
  }, [booking._id]);
  if (!where?.live) return null;
  const { driver, customer } = where, row = (who, p, late = "Not shared") => (
    <li className="flex flex-wrap items-center justify-between gap-x-4 py-2.5"><span className="font-bold text-stone-900">{who}</span>{p ? <a href={mapOf(p)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 font-bold underline underline-offset-4"><MapPin className="size-4" aria-hidden="true" /> On the map, {agoText(p.at, where.now)}</a> : <span className="text-stone-600">{late}</span>}</li>
  );
  return (
    <Panel title="Where are they now?" className={className}>
      <ul className="divide-y divide-stone-200 rounded-2xl bg-stone-100 px-4 text-sm">{row(ourPerson(booking)?.name || "Driver", driver)}{row(booking.userId?.name || "Customer", customer, booking.shareLocation ? "Will share it" : undefined)}</ul>
      {(where.hereAt || (driver && customer)) && <p className="mt-3 text-sm text-stone-900">{where.hereAt && `The driver was at the pickup place ${agoText(where.hereAt, where.now)}. `}{driver && customer && `They are ${farText(metres(driver, customer))} apart.`}</p>}
    </Panel>
  );
}

const MATCH = { match: ["verified", "Fits together"], check: ["rejected", "Does not fit"], checked: ["verified", "Checked by you"], one: ["pending", "Only one side"] };
const ICON = { true: [CheckCircle2, "text-emerald-700"], false: [AlertTriangle, "text-red-700"], null: [Info, "text-stone-500"] };

// Not clear? Ask the person who took it for a new one. The number stays the same.
function Unclear({ booking, photo, item, onChange }) {
  const [busy, setBusy] = useState(false);
  async function ask() {
    setBusy(true);
    try { await tripApi.askPhoto(booking._id, photo); toast.success(`The ${item.by} was asked`); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); onChange(); }
  }
  return (
    <div className="mt-1 text-sm">
      {item.askNew ? <p className="rounded-lg bg-amber-200 px-3 py-2 font-bold text-stone-900">You asked for a new photo</p>
        : item.by !== "office" && booking.status !== "cancelled" && (photo.what === "meter" || item.status === "pending") && <button type="button" disabled={busy} onClick={ask} className="min-h-11 text-left font-bold text-stone-900 underline underline-offset-4 disabled:opacity-60">Not clear? Ask for a new photo</button>}
      {item.old?.map((o, i) => <a key={o.url} href={o.url} target="_blank" rel="noreferrer" className="block py-1.5 text-stone-600 underline underline-offset-4">See old photo{item.old.length > 1 ? ` ${i + 1}` : ""}</a>)}
    </div>
  );
}

// One photo of the meter, or an empty place when that side did not add one
function Shot({ who, proof: p, booking, onChange }) {
  if (!p) return <div className="grid aspect-[4/3] place-content-center rounded-xl border-2 border-dashed border-stone-300 p-2 text-center text-sm text-stone-600"><b className="text-stone-900">{who}</b>No photo</div>;
  return <div><a href={p.image.url} target="_blank" rel="noreferrer" className="block text-sm text-stone-600"><img src={p.image.url} alt={`Meter photo, ${who}, ${p.km} km`} loading="lazy" className="mb-2 aspect-[4/3] w-full rounded-xl bg-stone-100 object-cover" /><b className="block text-lg leading-tight text-stone-900 tabular-nums">{p.km} km</b>{who}<span className="block text-xs">{showDateTime(p.at)}</span></a><Unclear booking={booking} photo={{ what: "meter", key: p.at }} item={p} onChange={onChange} /></div>;
}

// Admin: do the driver and the customer say the same? Photos side by side, and what does not fit.
export function MeterPanel({ booking, onChange, className }) {
  const [asking, setAsking] = useState(false), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  const all = booking.proofs || [], match = booking.match;
  if (!all.length && !match?.lines.length) return null;
  const find = (by, when, at) => all.filter((p) => p.by === by && p.when === when).at(at);
  const self = isStepped(booking), names = { driver: booking.deliverId?.name || "Driver", customer: "Phone of the customer", office: "You" };
  if (self) return (
    <Panel title="Meter photos" description="The start when the car was handed over, the end at your office." className={className}>
      {match?.lines.filter((l) => l.ok === false).map((l) => <p key={l.text} className="mb-4 rounded-xl bg-red-100 px-4 py-3 text-sm font-bold text-red-900">{l.text}</p>)}
      <div className="grid max-w-xl grid-cols-2 gap-3">{all.map((p) => <Shot key={p.at} who={`${p.when === "start" ? "Start" : "End"}, ${names[p.by]}`} proof={p} booking={booking} onChange={onChange} />)}</div>
    </Panel>
  );
  const main = [["Start", find("driver", "start", 0), find("customer", "start", 0)], ["End", find("driver", "end", -1), find("customer", "end", 0)]].filter(([, d, c]) => d || c);
  const more = all.filter((p) => !main.some((row) => row.includes(p)));
  async function confirm(e) {
    e.preventDefault();
    setBusy(true);
    try { await tripApi.confirmProof(booking._id, note); toast.success("Saved"); setAsking(false); setNote(""); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); onChange(); }
  }
  return (
    <Panel title="Proof match" description="The meter photos of both sides. Nobody can change the numbers." aside={match && <StatusBadge status={MATCH[match.state][0]} label={MATCH[match.state][1]} />} className={className}>
      {match?.lines.length > 0 && (
        <ul className={`mb-4 space-y-2 rounded-2xl p-4 text-sm text-stone-900 ${match.state === "check" ? "bg-red-100" : "bg-stone-100"}`}>
          {match.lines.map((l) => { const [Icon, colour] = ICON[l.ok]; return <li key={l.text} className="flex gap-2.5"><Icon className={`mt-px size-5 shrink-0 ${colour}`} aria-label={l.ok === false ? "Does not fit" : l.ok ? "Fits" : "Good to know"} /> <span className="min-w-0">{l.text}</span></li>; })}
        </ul>
      )}
      {match?.state === "checked" && <p className="mb-4 text-sm break-words text-stone-900">You checked this on {showDateTime(match.checkedAt)}.{match.note && ` “${match.note}”`}</p>}
      {match?.state === "check" && (asking ? (
        <form onSubmit={confirm} className="mb-5 space-y-3">
          <Input label="What did you find out? (can be empty)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Called both, the driver went to wash the car" autoFocus />
          <div className="flex gap-2.5"><Button variant="secondary" onClick={() => setAsking(false)}>Back</Button><Button type="submit" loading={busy}>Save</Button></div>
        </form>
      ) : <Button variant="secondary" className="mb-5" onClick={() => setAsking(true)}>I checked it, it is fine</Button>)}
      <div className="space-y-5">
        {main.map(([name, d, c]) => (
          <section key={name}>
            <h3 className="mb-2 text-base text-stone-900">{name}</h3>
            <div className="grid grid-cols-2 gap-3">{booking.driverId || d ? <Shot who="Driver" proof={d} booking={booking} onChange={onChange} /> : null}<Shot who="Customer" proof={c} booking={booking} onChange={onChange} /></div>
          </section>
        ))}
      </div>
      {more.length > 0 && (
        <details className="mt-5 border-t border-stone-200 pt-2">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-stone-900 underline underline-offset-4">Other photos of the driver ({more.length})</summary>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">{more.map((p) => <Shot key={p.at} who={p.when === "start" ? "Clock in" : "Clock out"} proof={p} booking={booking} onChange={onChange} />)}</div>
        </details>
      )}
    </Panel>
  );
}

const DONE = { rent: "Cut from the rent", cash: "Paid back in cash", online: "Paid back online", salary: "Added to the salary" };

// One side of a fuel bill: photo and amount
function BillShot({ who, bill, paise, booking, onChange }) {
  return (
    <div className="min-w-0 text-sm text-stone-600">
      {bill ? <a href={bill.image.url} target="_blank" rel="noreferrer"><img src={bill.image.url} alt={`Fuel bill, ${who}`} loading="lazy" className="aspect-[4/3] w-full rounded-xl bg-stone-100 object-cover" /></a>
        : <span className="grid aspect-[4/3] w-full place-items-center rounded-xl border-2 border-dashed border-stone-300 p-3 text-center font-bold">No photo yet</span>}
      <p className="mt-2 font-bold text-stone-900">{who}</p>
      {bill && <><p className="font-display text-2xl leading-none text-stone-900">{formatRupees(paise ?? bill.amountPaise)}</p><p className="mt-1">{fuelName(bill.fuel)}, {showDateTime(bill.at)}{bill.km !== null && `, meter ${bill.km} km`}</p><Unclear booking={booking} photo={{ what: "fuel", key: bill._id }} item={bill} onChange={onChange} /></>}
    </div>
  );
}

// One fuel bill. With our driver there are two photos of it: the app compares them, then the admin accepts or not.
function Bill({ booking, bill: f, left, onChange }) {
  const [busy, setBusy] = useState(""), [no, setNo] = useState(false), [why, setWhy] = useState(""), [use, setUse] = useState(""), [alone, setAlone] = useState(false);
  const both = !!f.pair && booking.drivingOption === "driver", other = otherBill(booking, f), mine = f.wrotePaise || f.amountPaise, same = other && sameBill({ ...f, amountPaise: mine }, other);
  const customer = f.by === "customer" ? f : null, driver = f.by === "driver" ? f : other, oldDriver = f.by === "driver" && !f.pair; // paid by a driver, from before
  const paise = use === "driver" && other ? other.amountPaise : f.amountPaise, open = f.status === "pending";
  // Ready to accept: both are the same, or the admin decided what is right
  const ready = !both || (customer && (other ? same || !!use : alone));
  async function answer(choice, note) {
    if (["cash", "online"].includes(choice) && !window.confirm(`Did you give back ${formatRupees(paise)}? The website does not send money, it only writes it down.`)) return;
    setBusy(choice);
    try { await tripApi.answerFuel(booking._id, f._id, choice, { note, ...(!["reject", "undo"].includes(choice) && both && !same && { sure: true, ...(use && { use }) }) }); toast.success("Saved"); setNo(false); setWhy(""); setUse(""); setAlone(false); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(""); onChange(); }
  }
  const button = (choice, label, variant = "secondary") => <Button size="sm" variant={variant} disabled={!!busy} loading={busy === choice} onClick={() => answer(choice)}>{label}</Button>;
  return (
    <li className="py-5 first:pt-0 last:pb-0">
      <div className="grid max-w-xl grid-cols-2 gap-3">
        {(both || customer) && <BillShot who="Customer, paid it" bill={customer} paise={customer && mine} booking={booking} onChange={onChange} />}
        {(both || !customer) && <BillShot who={oldDriver ? "Driver, paid it" : "Driver"} bill={driver} booking={booking} onChange={onChange} />}
      </div>
      {both && (other ? <p className={`mt-3 flex gap-2.5 rounded-xl px-4 py-3 text-sm font-bold ${same ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-900"}`}>{same ? <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" /> : <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />} {same ? "Both bills are the same." : Math.abs(mine - other.amountPaise) < 100 ? "The amount is the same, but not the fuel." : `Not the same: ${formatRupees(Math.abs(mine - other.amountPaise))} apart. Look at both photos.`}</p>
        : open && <p className="mt-3 rounded-xl bg-amber-200 px-4 py-3 text-sm font-bold text-stone-900">{customer ? "The driver" : "The customer"} was asked for a photo of the same bill. Please wait for it.</p>)}
      {f.want && open && <p className="mt-3 text-sm font-bold text-stone-900">The customer wants: {f.want === "rent" ? "cut it from the rent" : "money back"}</p>}
      {!open ? <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-stone-900"><StatusBadge status={f.status === "approved" ? "verified" : "rejected"} label={f.status === "approved" ? `${DONE[f.settle]}, ${formatRupees(f.amountPaise)}` : "Not accepted"} />{f.answer && <span className="break-words">{f.answer}</span>}{button("undo", "Undo", "ghost")}</p>
        : no ? (
          <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); answer("reject", why); }}>
            <Input label="Why not?" value={why} onChange={(e) => setWhy(e.target.value)} maxLength={200} placeholder="The photo is not clear" autoFocus />
            <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setNo(false)}>Back</Button><Button size="sm" type="submit" loading={busy === "reject"}>Send</Button></div>
          </form>
        ) : (
          <div className="mt-3 space-y-3">
            {both && other && !same && <Choice label="Which one is right?" value={use} onChange={setUse} options={[{ value: "customer", label: `Customer, ${formatRupees(mine)}` }, { value: "driver", label: `Driver, ${formatRupees(other.amountPaise)}` }]} />}
            {ready && customer && booking.status !== "cancelled" && paise > left && <p className="text-sm">The customer has only {formatRupees(left)} left to pay, so give this money back.</p>}
            <div className="flex flex-wrap gap-2">
              {ready && <>{oldDriver ? button("salary", "Add to salary", "accent") : paise <= left && booking.status !== "cancelled" && button("rent", "Accept, cut from the rent", f.want === "back" ? "secondary" : "accent")}
                {button("cash", oldDriver ? "Paid back in cash" : "Accept, paid back in cash")}{button("online", oldDriver ? "Paid back online" : "Accept, paid back online")}</>}
              {both && customer && !other && !alone && <Button size="sm" variant="secondary" onClick={() => setAlone(true)}>Go on without the photo of the driver</Button>}
              <Button size="sm" variant="danger" disabled={!!busy} onClick={() => { setWhy(""); setNo(true); }}>Not accepted</Button>
            </div>
          </div>
        )}
    </li>
  );
}

// Admin: fuel bills. The customer pays them.
export function FuelPanel({ booking, onChange, className }) {
  const bills = (booking.fuel || []).filter((f) => !(f.by === "driver" && otherBill(booking, f))), left = paymentSummary(booking).balance;
  if (!bills.length) return null;
  return (
    <Panel title="Fuel bills" description={booking.drivingOption === "driver" ? "The customer pays. The customer and the driver both send the same bill. Compare, then accept." : "The customer pays. Look at the photo, then accept."} className={className}>
      <ul className="divide-y divide-stone-200">{bills.map((f) => <Bill key={f._id} booking={booking} bill={f} left={left} onChange={onChange} />)}</ul>
    </Panel>
  );
}
