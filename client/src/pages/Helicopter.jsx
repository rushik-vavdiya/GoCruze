import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Plane, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import { CONTACT } from "../config/app.js";
import { helicopterConditions, helicopterExtras, helicopterPackages, helicopterRules, helicopterSteps } from "../data/helicopter.js";
import Input from "../components/ui/Input.jsx";
import Button from "../components/ui/Button.jsx";
import Textarea from "../components/ui/Textarea.jsx";
import { isPhone } from "../utils/validate.js";
import { formatRupees } from "../utils/format.js";
import * as messageApi from "../api/message.api.js";
import { getErrorMessage, getFieldErrors } from "../utils/errors.js";

const rupees = (n) => formatRupees(n * 100);
// Photo from Wikimedia Commons (CC BY 4.0): "Tengboche, Helicopter in flight, Mountains of Nepal".
const heroPhoto = (w) => `https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Tengboche%2C_Helicopter_in_flight%2C_Mountains_of_Nepal.jpg/${w}px-Tengboche%2C_Helicopter_in_flight%2C_Mountains_of_Nepal.jpg`;
const photoPage = "https://commons.wikimedia.org/wiki/File:Tengboche,_Helicopter_in_flight,_Mountains_of_Nepal.jpg";
const today = new Date().toISOString().slice(0, 10);

// Helicopter rental for wedding entry: packages, conditions, rules and an enquiry form.
// The enquiry goes to the admin Messages page with the topic "Helicopter wedding".
export default function Helicopter() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", date: "", city: "", venue: "", people: "2", packageId: "vidaai", note: "" });
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const selected = helicopterPackages.find((p) => p.id === form.packageId);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  async function submit(e) {
    e.preventDefault();
    const found = {};
    if (form.name.trim().length < 2) found.name = "Enter your name";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) found.email = "Enter a valid email";
    if (!isPhone(form.phone)) found.phone = "Enter a valid phone number";
    if (!form.date) found.date = "Choose the wedding date";
    else if (form.date < today) found.date = "Date cannot be in the past";
    if (form.city.trim().length < 2) found.city = "Enter the city";
    if (form.venue.trim().length < 2) found.venue = "Enter the venue name";
    const people = Number(form.people);
    if (!Number.isInteger(people) || people < 1 || people > 4) found.people = "Between 1 and 4 passengers";
    if (!agree) found.agree = "Please accept the conditions";
    setErrors(found);
    if (Object.keys(found).length) return;

    const pack = helicopterPackages.find((p) => p.id === form.packageId);
    const message = [
      `Helicopter wedding enquiry`,
      `Package: ${pack?.name}`,
      `Date: ${form.date}`,
      `City: ${form.city.trim()}`,
      `Venue: ${form.venue.trim()}`,
      `Passengers: ${people}`,
      form.note.trim() && `Note: ${form.note.trim()}`,
    ].filter(Boolean).join("\n");

    setSending(true);
    try {
      await messageApi.sendMessage({ name: form.name, email: form.email, phone: form.phone, topic: "Helicopter wedding", message });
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
        <img src={heroPhoto(1280)} srcSet={`${heroPhoto(640)} 640w, ${heroPhoto(1280)} 1280w, ${heroPhoto(1920)} 1920w`} sizes="100vw" alt="" fetchPriority="high" decoding="async" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-70" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-stone-950 via-stone-950/70 to-stone-950/10" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950/80 via-transparent to-transparent" />
        <div className="mx-auto max-w-[1700px] px-5 pt-20 pb-24 sm:px-8 sm:pt-32 sm:pb-40">
          <p className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] text-amber-400 uppercase">
            <span className="h-px w-8 bg-amber-400" aria-hidden="true" /> Helicopter wedding entry
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">
            Arrive from the sky on <span className="italic text-amber-400">your big day.</span>
          </h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-stone-300">
            Rent a helicopter for the groom's or bride's grand entry, a vidaai send-off, or a scenic flight. We handle the operator, permissions and ground crew.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#enquiry" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-amber-400 px-6 text-sm font-semibold text-stone-900 transition hover:bg-amber-300"><Plane className="size-4" aria-hidden="true" /> Ask for a quote</a>
            <a href="#rules" className="inline-flex min-h-12 items-center rounded-full border border-white/25 px-6 text-sm font-medium text-white transition hover:bg-white/10">Read the rules</a>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-2 text-sm text-stone-200">
            {["Licensed operator", "Ground crew included", "Permission help", "Daylight flights"].map((t) => (
              <li key={t} className="flex items-center gap-2"><CheckCircle2 className="size-4 text-amber-400" aria-hidden="true" />{t}</li>
            ))}
          </ul>
        </div>
        <a href={photoPage} target="_blank" rel="noreferrer" className="absolute right-3 bottom-2 text-[11px] text-stone-400 hover:text-white">Photo: Wikimedia Commons, CC BY 4.0</a>
      </section>

      {/* Packages */}
      <section className="mx-auto max-w-[1700px] px-5 py-14 sm:px-8 sm:py-20">
        <h2 className="font-display text-4xl text-stone-900 sm:text-5xl">Choose a package</h2>
        <p className="mt-3 max-w-xl text-[15px] text-stone-600">Sample rates in Indian rupees. The final price depends on the date, route and venue.</p>
        <ul className="mt-8 grid gap-4 lg:grid-cols-3">
          {helicopterPackages.map((p) => (
            <li key={p.id} className={`flex flex-col rounded-3xl p-7 ring-1 ${p.featured ? "bg-stone-900 text-white ring-stone-900" : "bg-white text-stone-900 ring-stone-900/10"}`}>
              {p.featured && <span className="mb-3 w-fit rounded-full bg-amber-400 px-3 py-1 text-xs font-semibold text-stone-900">Most booked</span>}
              <h3 className="font-display text-3xl">{p.name}</h3>
              <p className={`mt-1 text-sm ${p.featured ? "text-stone-400" : "text-stone-500"}`}>{p.flight}</p>
              <p className="mt-5 font-display text-4xl">{rupees(p.price)}<span className={`ml-1 text-sm font-sans ${p.featured ? "text-stone-400" : "text-stone-500"}`}>+ GST</span></p>
              <p className={`mt-3 text-sm ${p.featured ? "text-stone-300" : "text-stone-600"}`}>{p.note}</p>
              <ul className="mt-5 space-y-2.5 text-sm">
                {p.includes.map((item) => (
                  <li key={item} className="flex gap-2.5"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden="true" /><span>{item}</span></li>
                ))}
              </ul>
              <button type="button" onClick={() => { setForm((f) => ({ ...f, packageId: p.id })); document.getElementById("enquiry")?.scrollIntoView({ behavior: "smooth" }); }}
                className={`mt-auto min-h-11 rounded-full px-5 pt-0 text-sm font-semibold transition ${p.featured ? "bg-amber-400 text-stone-900 hover:bg-amber-300" : "bg-stone-900 text-white hover:bg-stone-700"} mt-7`}>
                Choose this package
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-6 rounded-3xl bg-white p-6 ring-1 ring-stone-900/10">
          <h3 className="font-display text-2xl text-stone-900">Extras</h3>
          <ul className="mt-3 divide-y divide-stone-100 text-sm">
            {helicopterExtras.map((x) => (
              <li key={x.label} className="flex flex-wrap justify-between gap-2 py-3">
                <span className="text-stone-700">{x.label}</span>
                <span className="font-semibold text-stone-900">{typeof x.price === "number" ? `${rupees(x.price)} ${x.unit}` : x.price}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Conditions and rules */}
      <section id="rules" className="bg-stone-100 py-14 sm:py-20">
        <div className="mx-auto grid max-w-[1700px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="font-display text-4xl text-stone-900 sm:text-5xl">Conditions</h2>
            <ul className="mt-6 space-y-3">
              {helicopterConditions.map((c) => (
                <li key={c} className="flex gap-3 rounded-2xl bg-white p-4 text-sm leading-relaxed text-stone-700 ring-1 ring-stone-900/5"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden="true" />{c}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-4xl text-stone-900 sm:text-5xl">Rules</h2>
            <dl className="mt-6 space-y-3">
              {helicopterRules.map((r) => (
                <div key={r.title} className="rounded-2xl bg-white p-5 ring-1 ring-stone-900/5">
                  <dt className="text-sm font-semibold text-stone-900">{r.title}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-stone-600">{r.text}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 flex gap-2 rounded-2xl bg-amber-50 p-4 text-sm text-stone-700 ring-1 ring-amber-200"><AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-700" aria-hidden="true" />Aviation rules and approvals change by state and airspace. The final rules come from the licensed operator and the authorities for your venue.</p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-[1700px] px-5 py-14 sm:px-8 sm:py-20">
        <h2 className="font-display text-4xl text-stone-900 sm:text-5xl">How it works</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {helicopterSteps.map(([title, text], i) => (
            <li key={title} className="rounded-3xl bg-white p-6 ring-1 ring-stone-900/10">
              <span className="grid size-9 place-items-center rounded-full bg-amber-100 text-sm font-semibold text-amber-700">{i + 1}</span>
              <p className="mt-4 font-semibold text-stone-900">{title}</p>
              <p className="mt-1 text-sm text-stone-600">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Enquiry */}
      <section id="enquiry" className="mx-auto max-w-[1700px] scroll-mt-24 px-5 pb-20 sm:px-8">
        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        {sent ? (
          <div className="grid place-items-center rounded-[2rem] bg-white p-10 text-center ring-1 ring-stone-900/5 sm:p-16">
            <span className="grid size-16 place-items-center rounded-full bg-amber-400 text-stone-900"><CheckCircle2 className="size-8" aria-hidden="true" /></span>
            <h2 className="mt-6 font-display text-3xl text-stone-900 sm:text-4xl">Enquiry sent</h2>
            <p className="mt-2 max-w-sm text-sm text-stone-600">Thank you. We will check the landing site and send a quote to your email. For urgent dates call {CONTACT.phone}.</p>
            <Link to="/" className="mt-6 text-sm font-semibold text-stone-900 underline">Back to home</Link>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="rounded-[2rem] bg-white p-6 shadow-[0_30px_70px_-40px_rgba(28,25,23,0.45)] ring-1 ring-stone-900/5 sm:p-10">
            <p className="text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase">Helicopter booking form</p>
            <h2 className="mt-1 font-display text-3xl text-stone-900 sm:text-4xl">Book your helicopter entry</h2>
            <p className="mt-1 text-sm text-stone-500">This is an enquiry, not a booking. Nothing is charged.</p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Input label="Your name" value={form.name} onChange={set("name")} error={errors.name} />
              <Input label="Email" type="email" value={form.email} onChange={set("email")} error={errors.email} />
              <Input label="Phone" type="tel" value={form.phone} onChange={set("phone")} error={errors.phone} />
              <Input label="Wedding date" type="date" min={today} value={form.date} onChange={set("date")} error={errors.date} />
              <Input label="City" value={form.city} onChange={set("city")} error={errors.city} />
              <Input label="Venue name" value={form.venue} onChange={set("venue")} error={errors.venue} />
              <div>
                <label htmlFor="heli-pack" className="mb-1.5 block text-[13px] font-medium text-stone-700">Package</label>
                <select id="heli-pack" value={form.packageId} onChange={set("packageId")} className="block h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-stone-900 outline-none focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10">
                  {helicopterPackages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <Input label="Passengers (1 to 4)" type="number" min="1" max="4" value={form.people} onChange={set("people")} error={errors.people} />
              <Textarea label="Anything else? (optional)" rows={4} value={form.note} onChange={set("note")} className="sm:col-span-2" />
            </div>
            <label className="mt-5 flex items-start gap-3 text-sm text-stone-700">
              <input type="checkbox" checked={agree} onChange={(e) => { setAgree(e.target.checked); setErrors((er) => ({ ...er, agree: undefined })); }} className="mt-0.5 size-4 accent-stone-900" />
              <span>I have read the conditions and rules above.</span>
            </label>
            {errors.agree && <p className="mt-1.5 text-xs text-red-700">{errors.agree}</p>}
            <Button type="submit" size="lg" loading={sending} className="mt-6 w-full">Send booking request</Button>
          </form>
        )}
        {!sent && (
          <aside className="h-fit rounded-3xl bg-stone-900 p-6 text-white lg:sticky lg:top-24">
            <p className="text-xs font-medium tracking-wider text-amber-400 uppercase">Your booking</p>
            <p className="mt-2 font-display text-3xl">{selected?.name}</p>
            <p className="text-sm text-stone-400">{selected?.flight}</p>
            <p className="mt-4 font-display text-4xl">{rupees(selected?.price || 0)}<span className="ml-1 font-sans text-sm text-stone-400">+ GST</span></p>
            <dl className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-stone-400">Advance (50%)</dt><dd>{rupees(Math.round((selected?.price || 0) / 2))}</dd></div>
              <div className="flex justify-between"><dt className="text-stone-400">Passengers</dt><dd>{form.people || "-"}</dd></div>
              <div className="flex justify-between"><dt className="text-stone-400">Date</dt><dd>{form.date || "-"}</dd></div>
            </dl>
            <p className="mt-4 text-xs text-stone-400">Sample price. We confirm the final quote and permissions before you pay anything.</p>
          </aside>
        )}
        </div>
      </section>
    </>
  );
}
