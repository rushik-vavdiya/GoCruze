import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bus, CarFront, CheckCircle2, Minus, Plus, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import { CONTACT } from "../config/app.js";
import {
  convoyAddons, convoyCars, convoyConditions, convoyEstimate, convoyExtraHour, convoyExtraKm,
  convoyMaxCars, convoyMinCars, convoyPresets, convoyRules, convoySteps,
} from "../data/convoy.js";
import Input from "../components/ui/Input.jsx";
import Button from "../components/ui/Button.jsx";
import Textarea from "../components/ui/Textarea.jsx";
import { isPhone } from "../utils/validate.js";
import { formatRupees } from "../utils/format.js";
import * as messageApi from "../api/message.api.js";
import * as carApi from "../api/car.api.js";
import { imageUrl } from "../utils/image.js";
import { getErrorMessage, getFieldErrors } from "../utils/errors.js";

const rupees = (n) => formatRupees(n * 100);
const today = new Date().toISOString().slice(0, 10);

// Wedding convoy: rent many cars together (for example 2 Fortuners, 4 Scorpios and 2 Thars).
// The enquiry goes to the admin Messages page with the topic "Wedding convoy".
export default function Convoy() {
  const [counts, setCounts] = useState({ fortuner: 2, scorpio: 4, thar: 2 });
  const [addons, setAddons] = useState({ decor: true });
  const [form, setForm] = useState({ name: "", email: "", phone: "", date: "", days: "1", city: "", pickup: "", note: "" });
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  // Photos come from our own fleet (matched by car name). A car with no match shows an icon.
  const [photos, setPhotos] = useState({});
  useEffect(() => {
    carApi.getCars({ all: true }).then((r) => {
      const map = {};
      for (const car of r.items) {
        const hit = convoyCars.find((c) => c.match?.test(car.displayName));
        if (hit && !map[hit.id] && car.images?.[0]) map[hit.id] = car.images[0].url;
      }
      setPhotos(map);
    }).catch(() => {});
  }, []);
  const heroCar = photos.rangerover || photos.fortuner || photos.eclass;

  const days = Math.min(5, Math.max(1, Number(form.days) || 1));
  const estimate = useMemo(() => convoyEstimate(counts, days, addons), [counts, days, addons]);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };
  const change = (id, delta) =>
    setCounts((c) => {
      const next = Math.max(0, (c[id] || 0) + delta);
      const total = Object.values({ ...c, [id]: next }).reduce((a, b) => a + b, 0);
      return total > convoyMaxCars ? c : { ...c, [id]: next };
    });

  async function submit(e) {
    e.preventDefault();
    const found = {};
    if (estimate.cars < convoyMinCars) found.cars = `Choose at least ${convoyMinCars} cars`;
    if (form.name.trim().length < 2) found.name = "Enter your name";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) found.email = "Enter a valid email";
    if (!isPhone(form.phone)) found.phone = "Enter a valid phone number";
    if (!form.date) found.date = "Choose the wedding date";
    else if (form.date < today) found.date = "Date cannot be in the past";
    if (form.city.trim().length < 2) found.city = "Enter the city";
    if (form.pickup.trim().length < 2) found.pickup = "Enter the pickup point";
    if (!agree) found.agree = "Please accept the conditions";
    setErrors(found);
    if (Object.keys(found).length) return;

    const lines = convoyCars.filter((c) => counts[c.id] > 0).map((c) => `${counts[c.id]} x ${c.name}`);
    const chosenAddons = convoyAddons.filter((a) => addons[a.id]).map((a) => a.label);
    const message = [
      "Wedding convoy enquiry",
      `Cars (${estimate.cars}): ${lines.join(", ")}`,
      `Date: ${form.date}, ${days} day(s)`,
      `City: ${form.city.trim()}`,
      `Pickup: ${form.pickup.trim()}`,
      `Add-ons: ${chosenAddons.join(", ") || "none"}`,
      `Estimate shown to customer: ${rupees(estimate.total)} + GST`,
      form.note.trim() && `Note: ${form.note.trim()}`,
    ].filter(Boolean).join("\n");

    setSending(true);
    try {
      await messageApi.sendMessage({ name: form.name, email: form.email, phone: form.phone, topic: "Wedding convoy", message });
      setSent(true);
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <section className="relative isolate overflow-hidden bg-stone-950 text-white">
        <div className="absolute -top-40 -left-32 -z-10 size-[36rem] rounded-full bg-amber-500/20 blur-[140px]" />
        <div className="absolute inset-0 -z-20 bg-gradient-to-br from-stone-950 via-stone-900 to-stone-800" />
        {heroCar && <img src={imageUrl(heroCar, 1600)} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-60" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-stone-950 via-stone-950/70 to-stone-950/10" />
        <div className="mx-auto max-w-[1700px] px-5 pt-20 pb-24 sm:px-8 sm:pt-32 sm:pb-40">
          <p className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] text-amber-400 uppercase">
            <span className="h-px w-8 bg-amber-400" aria-hidden="true" /> Wedding convoy
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">
            One entry, <span className="italic text-amber-400">many cars.</span>
          </h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-stone-300">
            Rent a whole convoy for the baraat or wedding entry: Fortuners, Scorpios, Thars and luxury cars together, with drivers and flower decoration.
          </p>
          <a href="#build" className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-amber-400 px-6 text-sm font-semibold text-stone-900 transition hover:bg-amber-300"><CarFront className="size-4" aria-hidden="true" /> Build your convoy</a>
        </div>
      </section>

      <section id="build" className="mx-auto grid max-w-[1700px] scroll-mt-24 gap-8 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.3fr_0.7fr]">
        <div>
          <h2 className="font-display text-4xl text-stone-900 sm:text-5xl">Build your convoy</h2>
          <p className="mt-3 text-[15px] text-stone-600">Sample rates per car, per day, with driver. Start from a combination or choose your own.</p>

          <div className="mt-6 flex flex-wrap gap-2">
            {convoyPresets.map((p) => (
              <button key={p.name} type="button" onClick={() => setCounts(p.cars)} title={p.note}
                className="min-h-11 rounded-full border border-stone-300 px-4 text-sm font-medium text-stone-700 transition hover:border-stone-900">
                {p.name}
              </button>
            ))}
            <button type="button" onClick={() => setCounts({})} className="min-h-11 rounded-full px-4 text-sm text-stone-500 underline">Clear</button>
          </div>

          <ul className="mt-6 space-y-3">
            {convoyCars.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-4 ring-1 ring-stone-900/10">
                <div className="flex items-center gap-4">
                  <div className="grid h-14 w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-stone-100 text-stone-400">
                    {photos[c.id] || c.image ? <img src={imageUrl(photos[c.id] || c.image, 240)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /> : (c.seats > 7 ? <Bus className="size-5" aria-hidden="true" /> : <CarFront className="size-5" aria-hidden="true" />)}
                  </div>
                  <div>
                    <p className="font-semibold text-stone-900">{c.name}</p>
                    <p className="text-xs text-stone-500">{c.kind} · {c.seats} seats</p>
                  </div>
                </div>
                <p className="ml-auto text-sm text-stone-700"><span className="font-semibold text-stone-900">{rupees(c.price)}</span> / day</p>
                <div className="flex items-center gap-2" role="group" aria-label={`${c.name} quantity`}>
                  <button type="button" onClick={() => change(c.id, -1)} disabled={!counts[c.id]} aria-label={`Remove one ${c.name}`} className="grid size-10 place-items-center rounded-full border border-stone-300 text-stone-700 transition hover:border-stone-900 disabled:opacity-40"><Minus className="size-4" aria-hidden="true" /></button>
                  <span className="w-8 text-center text-lg font-semibold tabular-nums" aria-live="polite">{counts[c.id] || 0}</span>
                  <button type="button" onClick={() => change(c.id, 1)} aria-label={`Add one ${c.name}`} className="grid size-10 place-items-center rounded-full bg-stone-900 text-white transition hover:bg-stone-700"><Plus className="size-4" aria-hidden="true" /></button>
                </div>
              </li>
            ))}
          </ul>
          {errors.cars && <p className="mt-2 text-sm text-red-700">{errors.cars}</p>}

          <h3 className="mt-8 font-display text-2xl text-stone-900">Add-ons</h3>
          <ul className="mt-3 space-y-2">
            {convoyAddons.map((a) => (
              <li key={a.id}>
                <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-white p-4 text-sm ring-1 ring-stone-900/10">
                  <input type="checkbox" checked={!!addons[a.id]} onChange={(e) => setAddons((x) => ({ ...x, [a.id]: e.target.checked }))} className="size-4 accent-stone-900" />
                  <span className="flex-1 text-stone-800">{a.label}</span>
                  <span className="font-semibold text-stone-900">{rupees(a.price)}{a.perCar ? " / car / day" : " / day"}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>

        {/* Live estimate */}
        <aside className="h-fit rounded-3xl bg-stone-900 p-6 text-white lg:sticky lg:top-24">
          <p className="text-xs font-medium tracking-wider text-amber-400 uppercase">Your estimate</p>
          <p className="mt-2 font-display text-5xl">{rupees(estimate.total)}</p>
          <p className="text-sm text-stone-400">+ 18% GST · {estimate.cars} car{estimate.cars === 1 ? "" : "s"} · {days} day{days === 1 ? "" : "s"}</p>
          <dl className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-stone-400">Cars</dt><dd>{rupees(estimate.base)}</dd></div>
            {estimate.discount > 0 && <div className="flex justify-between text-amber-300"><dt>Convoy discount ({estimate.percent}%)</dt><dd>- {rupees(estimate.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-stone-400">Add-ons</dt><dd>{rupees(estimate.extras)}</dd></div>
          </dl>
          <p className="mt-4 text-xs text-stone-400">
            Includes 10 hours and 100 km per car per day. Extra: {rupees(convoyExtraKm)} per km and {rupees(convoyExtraHour)} per hour, per car. Tolls and parking extra. This is an estimate, not a final price.
          </p>
          {estimate.cars < convoyMinCars && <p className="mt-3 text-sm text-amber-300">Minimum {convoyMinCars} cars for a convoy.</p>}
        </aside>
      </section>

      <section className="bg-stone-100 py-14 sm:py-20">
        <div className="mx-auto grid max-w-[1700px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="font-display text-4xl text-stone-900 sm:text-5xl">Conditions</h2>
            <ul className="mt-6 space-y-3">
              {convoyConditions.map((c) => (
                <li key={c} className="flex gap-3 rounded-2xl bg-white p-4 text-sm leading-relaxed text-stone-700 ring-1 ring-stone-900/5"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden="true" />{c}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-4xl text-stone-900 sm:text-5xl">Rules</h2>
            <dl className="mt-6 space-y-3">
              {convoyRules.map((r) => (
                <div key={r.title} className="rounded-2xl bg-white p-5 ring-1 ring-stone-900/5">
                  <dt className="text-sm font-semibold text-stone-900">{r.title}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-stone-600">{r.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1700px] px-5 py-14 sm:px-8 sm:py-20">
        <h2 className="font-display text-4xl text-stone-900 sm:text-5xl">How it works</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {convoySteps.map(([title, text], i) => (
            <li key={title} className="rounded-3xl bg-white p-6 ring-1 ring-stone-900/10">
              <span className="grid size-9 place-items-center rounded-full bg-amber-100 text-sm font-semibold text-amber-700">{i + 1}</span>
              <p className="mt-4 font-semibold text-stone-900">{title}</p>
              <p className="mt-1 text-sm text-stone-600">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="enquiry" className="mx-auto max-w-3xl scroll-mt-24 px-5 pb-20 sm:px-8">
        {sent ? (
          <div className="grid place-items-center rounded-[2rem] bg-white p-10 text-center ring-1 ring-stone-900/5 sm:p-16">
            <span className="grid size-16 place-items-center rounded-full bg-amber-400 text-stone-900"><CheckCircle2 className="size-8" aria-hidden="true" /></span>
            <h2 className="mt-6 font-display text-3xl text-stone-900 sm:text-4xl">Enquiry sent</h2>
            <p className="mt-2 max-w-sm text-sm text-stone-600">Thank you. We will confirm the cars and send a final quote by email. For urgent dates call {CONTACT.phone}.</p>
            <Link to="/" className="mt-6 text-sm font-semibold text-stone-900 underline">Back to home</Link>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="rounded-[2rem] bg-white p-6 shadow-[0_30px_70px_-40px_rgba(28,25,23,0.45)] ring-1 ring-stone-900/5 sm:p-10">
            <p className="text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase">Convoy booking form</p>
            <h2 className="mt-1 font-display text-3xl text-stone-900 sm:text-4xl">Book your wedding convoy</h2>
            <p className="mt-1 text-sm text-stone-500">{estimate.cars} cars selected, estimate {rupees(estimate.total)} + GST. Nothing is charged now.</p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Input label="Your name" value={form.name} onChange={set("name")} error={errors.name} />
              <Input label="Email" type="email" value={form.email} onChange={set("email")} error={errors.email} />
              <Input label="Phone" type="tel" value={form.phone} onChange={set("phone")} error={errors.phone} />
              <Input label="Wedding date" type="date" min={today} value={form.date} onChange={set("date")} error={errors.date} />
              <Input label="Number of days (1 to 5)" type="number" min="1" max="5" value={form.days} onChange={set("days")} />
              <Input label="City" value={form.city} onChange={set("city")} error={errors.city} />
              <Input label="Pickup point" value={form.pickup} onChange={set("pickup")} error={errors.pickup} className="sm:col-span-2" />
              <Textarea label="Route, timings or anything else (optional)" rows={4} value={form.note} onChange={set("note")} className="sm:col-span-2" />
            </div>
            <label className="mt-5 flex items-start gap-3 text-sm text-stone-700">
              <input type="checkbox" checked={agree} onChange={(e) => { setAgree(e.target.checked); setErrors((er) => ({ ...er, agree: undefined })); }} className="mt-0.5 size-4 accent-stone-900" />
              <span>I have read the conditions and rules above.</span>
            </label>
            {errors.agree && <p className="mt-1.5 text-xs text-red-700">{errors.agree}</p>}
            <Button type="submit" size="lg" loading={sending} className="mt-6 w-full">Send booking request</Button>
          </form>
        )}
      </section>
    </>
  );
}
