import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, CheckCircle2, MapPin, Sun, Wallet } from "lucide-react";
import toast from "react-hot-toast";
import { CONTACT } from "../config/app.js";
import { BookingLayout, FormFooter, FormStep, GhostButton, HelpBox, PackagePicker, SummaryRow, Gallery, GoldButton, Ornament, RoyalHero, SectionTitle, Steps, TermsSection } from "../components/royal/Royal.jsx";
import { helicopterDefaults, helicopterSteps } from "../data/helicopter.js";
import useServicePage from "../hooks/useServicePage.js";
import Input from "../components/ui/Input.jsx";
import Button from "../components/ui/Button.jsx";
import Textarea from "../components/ui/Textarea.jsx";
import { isPhone } from "../utils/validate.js";
import { formatRupees } from "../utils/format.js";
import * as messageApi from "../api/message.api.js";
import { getErrorMessage, getFieldErrors } from "../utils/errors.js";

const rupees = (n) => formatRupees(n * 100);
// Banner photo (Unsplash): a helicopter against the sun.
const heroPhoto = (w) => `https://images.unsplash.com/photo-1763989898470-ab37481e85f0?auto=format&fit=crop&w=${w}&q=75`;
const today = new Date().toISOString().slice(0, 10);

// Helicopter rental for wedding entry: packages, conditions, rules and an enquiry form.
// The enquiry goes to the admin Messages page with the topic "Helicopter wedding".
export default function Helicopter() {
  const { packages: helicopterPackages, extras: helicopterExtras, conditions: helicopterConditions, rules: helicopterRules, gallery: helicopterGallery } = useServicePage("helicopter", helicopterDefaults);
  const [form, setForm] = useState({ name: "", email: "", phone: "", date: "", city: "", venue: "", people: "2", packageId: "vidaai", note: "" });
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const selected = helicopterPackages.find((p) => p.id === form.packageId) || helicopterPackages[0];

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

    const pack = selected;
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
      <RoyalHero
        eyebrow="Helicopter wedding entry"
        title="Arrive from the sky on"
        accent="your big day."
        text="A grand entry for the groom or bride, a vidaai send-off, or a scenic flight. We arrange the licensed operator, permissions and ground crew."
        image={heroPhoto(1280)}
        srcSet={`${heroPhoto(640)} 640w, ${heroPhoto(1280)} 1280w, ${heroPhoto(1920)} 1920w`}
      >
        <GoldButton href="#packages">View packages</GoldButton>
        <GhostButton href="#rules">Conditions & rules</GhostButton>
      </RoyalHero>

      <section id="packages" className="scroll-mt-20 bg-stone-100 py-16 sm:py-24">
        <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
          <SectionTitle eyebrow="Flight packages" title="Choose your entry" text="Sample prices in Indian rupees. The final price depends on the date, route and venue." />
          <ul className="mt-12 grid gap-6 lg:grid-cols-3">
            {helicopterPackages.map((p) => {
              const active = p.id === selected?.id;
              return (
                <li key={p.id} className={`flex flex-col rounded-[1.75rem] border p-7 transition ${active ? "border-amber-500 bg-stone-900 text-white shadow-2xl shadow-stone-900/30" : "border-amber-400/40 bg-white text-stone-900"}`}>
                  {p.featured && <span className="mb-3 w-fit rounded-full bg-gradient-to-b from-amber-300 to-amber-500 px-3 py-1 text-xs font-semibold text-stone-900">Most booked</span>}
                  <h3 className="font-display text-3xl">{p.name}</h3>
                  <p className={`text-sm ${active ? "text-stone-300" : "text-stone-500"}`}>{p.flight}</p>
                  <p className="mt-4 font-display text-4xl text-amber-500">{rupees(p.price)}<span className={`ml-1 font-sans text-sm ${active ? "text-stone-300" : "text-stone-500"}`}>+ GST</span></p>
                  <p className={`mt-3 text-sm ${active ? "text-stone-300" : "text-stone-600"}`}>{p.note}</p>
                  <ul className="mt-5 space-y-2.5 text-sm">
                    {p.includes.map((item) => (
                      <li key={item} className="flex gap-2.5"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden="true" /><span>{item}</span></li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => { setForm((f) => ({ ...f, packageId: p.id })); document.getElementById("book")?.scrollIntoView({ behavior: "smooth" }); }}
                    className={`mt-auto min-h-12 rounded-full px-5 text-sm font-semibold transition ${active ? "bg-gradient-to-b from-amber-300 to-amber-500 text-stone-900 hover:brightness-110" : "border border-stone-900 text-stone-900 hover:bg-stone-900 hover:text-white"} mt-7`}>
                    {active ? "Selected, book now" : "Choose this package"}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-8 rounded-[1.75rem] border border-amber-400/50 bg-white p-7">
            <Ornament />
            <h3 className="mt-4 text-center font-display text-2xl text-stone-900">Extras</h3>
            <ul className="mx-auto mt-3 max-w-2xl divide-y divide-stone-100 text-sm">
              {helicopterExtras.map((x) => (
                <li key={x.label} className="flex flex-wrap justify-between gap-2 py-3">
                  <span className="text-stone-700">{x.label}</span>
                  <span className="font-semibold text-stone-900">{typeof x.price === "number" ? `${rupees(x.price)} ${x.unit}` : x.price}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <Gallery images={helicopterGallery} eyebrow="Showcase" title="A grand entry, captured" text="A few moments from helicopter wedding entries. Tap a photo to see it larger." />

      <Steps steps={helicopterSteps} />

      <TermsSection
        highlights={[
          { icon: Wallet, value: "50%", label: "advance confirms your date" },
          { icon: CalendarClock, value: "7–14 days", label: "to get landing permissions, so book early" },
          { icon: Sun, value: "Daylight", label: "flights only, sunrise to sunset" },
          { icon: MapPin, value: "30 × 30 m", label: "clear, flat landing area needed at the venue" },
        ]}
        conditions={helicopterConditions}
        rules={helicopterRules}
        note="Aviation rules and approvals change by state and airspace. The final rules come from the licensed operator and the authorities for your venue."
      />

      <BookingLayout
        summary={
          !sent && (
            <>
              <p className="text-xs font-medium tracking-[0.16em] text-amber-400 uppercase">Your booking</p>
              <p className="mt-2 font-display text-3xl">{selected?.name}</p>
              <p className="text-sm text-stone-400">{selected?.flight}</p>
              <p className="mt-5 font-display text-4xl text-amber-400">{rupees(selected?.price || 0)}</p>
              <p className="text-xs text-stone-400">+ 18% GST · sample price</p>
              <dl className="mt-5 space-y-2.5 border-t border-white/10 pt-4 text-sm">
                <SummaryRow label="Advance (50%)" value={rupees(Math.round((selected?.price || 0) / 2))} />
                <SummaryRow label="Date" value={form.date || "Not chosen"} />
                <SummaryRow label="Venue" value={form.venue || "Not added"} />
                <SummaryRow label="Passengers" value={form.people || "-"} />
              </dl>
              <ul className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm text-stone-300">
                {(selected?.includes || []).slice(0, 3).map((x) => <li key={x} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-amber-400" aria-hidden="true" />{x}</li>)}
              </ul>
              <HelpBox phone={CONTACT.phone} />
            </>
          )
        }
      >
        {sent ? (
          <div className="grid place-items-center py-10 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-amber-400 text-stone-900"><CheckCircle2 className="size-8" aria-hidden="true" /></span>
            <h2 className="mt-6 font-display text-3xl text-stone-900 sm:text-4xl">Booking request sent</h2>
            <p className="mt-2 max-w-sm text-sm text-stone-600">Thank you. We will check the landing site and send a quote to your email. For urgent dates call {CONTACT.phone}.</p>
            <Link to="/" className="mt-6 text-sm font-semibold text-stone-900 underline">Back to home</Link>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <FormStep n="1" title="Choose your package" hint="You can change this any time before we confirm.">
              <PackagePicker value={selected?.id} onChange={(id) => setForm((f) => ({ ...f, packageId: id }))}
                options={helicopterPackages.map((p) => ({ id: p.id, name: p.name, meta: p.flight, price: rupees(p.price) }))} />
              <Input label="Passengers (1 to 4)" type="number" min="1" max="4" value={form.people} onChange={set("people")} error={errors.people} />
            </FormStep>

            <FormStep n="2" title="Your details" hint="Where we send the quote.">
              <Input label="Full name" value={form.name} onChange={set("name")} error={errors.name} autoComplete="name" />
              <Input label="Phone" type="tel" value={form.phone} onChange={set("phone")} error={errors.phone} autoComplete="tel" />
              <Input label="Email" type="email" value={form.email} onChange={set("email")} error={errors.email} autoComplete="email" className="sm:col-span-2" />
            </FormStep>

            <FormStep n="3" title="Wedding details" hint="We check the landing site and permissions for this place.">
              <Input label="Wedding date" type="date" min={today} value={form.date} onChange={set("date")} error={errors.date} />
              <Input label="City" value={form.city} onChange={set("city")} error={errors.city} />
              <Input label="Venue name" value={form.venue} onChange={set("venue")} error={errors.venue} className="sm:col-span-2" />
              <Textarea label="Anything else? (optional)" rows={4} value={form.note} onChange={set("note")} className="sm:col-span-2" />
            </FormStep>

            <FormFooter agree={agree} onAgree={(v) => { setAgree(v); setErrors((er) => ({ ...er, agree: undefined })); }} error={errors.agree} sending={sending}>
              <Button type="submit" size="lg" loading={sending} className="mt-5 w-full">Send booking request</Button>
            </FormFooter>
          </form>
        )}
      </BookingLayout>
    </>
  );
}
