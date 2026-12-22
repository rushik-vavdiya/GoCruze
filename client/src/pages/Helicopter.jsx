import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { CONTACT } from "../config/app.js";
import { BookingLayout, GhostButton, GoldButton, Ornament, RoyalHero, SectionTitle, Steps, TermsSection } from "../components/royal/Royal.jsx";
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
      <RoyalHero
        eyebrow="Helicopter wedding entry"
        title="Arrive from the sky on"
        accent="your big day."
        text="A grand entry for the groom or bride, a vidaai send-off, or a scenic flight. We arrange the licensed operator, permissions and ground crew."
        image={heroPhoto(1280)}
        srcSet={`${heroPhoto(640)} 640w, ${heroPhoto(1280)} 1280w, ${heroPhoto(1920)} 1920w`}
        credit={<a href={photoPage} target="_blank" rel="noreferrer" className="absolute right-3 bottom-3 text-[11px] text-[#eadfc8]/70 hover:text-white">Photo: Wikimedia Commons, CC BY 4.0</a>}
      >
        <GoldButton href="#packages">View packages</GoldButton>
        <GhostButton href="#rules">Conditions & rules</GhostButton>
      </RoyalHero>

      <section id="packages" className="scroll-mt-20 bg-[#fbf5e9] py-16 sm:py-24">
        <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
          <SectionTitle eyebrow="Flight packages" title="Choose your entry" text="Sample prices in Indian rupees. The final price depends on the date, route and venue." />
          <ul className="mt-12 grid gap-6 lg:grid-cols-3">
            {helicopterPackages.map((p) => {
              const active = p.id === form.packageId;
              return (
                <li key={p.id} className={`flex flex-col rounded-[1.75rem] border p-7 transition ${active ? "border-[#c99a3b] bg-[#2a0b13] text-[#fbf5e9] shadow-2xl shadow-[#2a0b13]/30" : "border-[#d9b25c]/40 bg-white text-[#2a0b13]"}`}>
                  {p.featured && <span className="mb-3 w-fit rounded-full bg-gradient-to-b from-[#e6c675] to-[#c99a3b] px-3 py-1 text-xs font-semibold text-[#2a0b13]">Most booked</span>}
                  <h3 className="font-display text-3xl">{p.name}</h3>
                  <p className={`text-sm ${active ? "text-[#eadfc8]" : "text-stone-500"}`}>{p.flight}</p>
                  <p className="mt-4 font-display text-4xl text-[#c99a3b]">{rupees(p.price)}<span className={`ml-1 font-sans text-sm ${active ? "text-[#eadfc8]" : "text-stone-500"}`}>+ GST</span></p>
                  <p className={`mt-3 text-sm ${active ? "text-[#eadfc8]" : "text-stone-600"}`}>{p.note}</p>
                  <ul className="mt-5 space-y-2.5 text-sm">
                    {p.includes.map((item) => (
                      <li key={item} className="flex gap-2.5"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#c99a3b]" aria-hidden="true" /><span>{item}</span></li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => { setForm((f) => ({ ...f, packageId: p.id })); document.getElementById("book")?.scrollIntoView({ behavior: "smooth" }); }}
                    className={`mt-auto min-h-12 rounded-full px-5 text-sm font-semibold transition ${active ? "bg-gradient-to-b from-[#e6c675] to-[#c99a3b] text-[#2a0b13] hover:brightness-110" : "border border-[#2a0b13] text-[#2a0b13] hover:bg-[#2a0b13] hover:text-white"} mt-7`}>
                    {active ? "Selected, book now" : "Choose this package"}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-8 rounded-[1.75rem] border border-[#d9b25c]/50 bg-white p-7">
            <Ornament />
            <h3 className="mt-4 text-center font-display text-2xl text-[#2a0b13]">Extras</h3>
            <ul className="mx-auto mt-3 max-w-2xl divide-y divide-stone-100 text-sm">
              {helicopterExtras.map((x) => (
                <li key={x.label} className="flex flex-wrap justify-between gap-2 py-3">
                  <span className="text-stone-700">{x.label}</span>
                  <span className="font-semibold text-[#2a0b13]">{typeof x.price === "number" ? `${rupees(x.price)} ${x.unit}` : x.price}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <Steps steps={helicopterSteps} />

      <TermsSection
        conditions={helicopterConditions}
        rules={helicopterRules}
        note="Aviation rules and approvals change by state and airspace. The final rules come from the licensed operator and the authorities for your venue."
      />

      <BookingLayout
        summary={
          !sent && (
            <>
              <p className="text-xs font-medium tracking-[0.25em] text-[#d9b25c] uppercase">Your booking</p>
              <p className="mt-2 font-display text-3xl">{selected?.name}</p>
              <p className="text-sm text-[#eadfc8]">{selected?.flight}</p>
              <p className="mt-4 font-display text-4xl text-[#d9b25c]">{rupees(selected?.price || 0)}</p>
              <p className="text-xs text-[#eadfc8]">+ 18% GST · sample price</p>
              <dl className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
                <div className="flex justify-between"><dt className="text-[#eadfc8]">Advance (50%)</dt><dd>{rupees(Math.round((selected?.price || 0) / 2))}</dd></div>
                <div className="flex justify-between"><dt className="text-[#eadfc8]">Passengers</dt><dd>{form.people || "-"}</dd></div>
                <div className="flex justify-between"><dt className="text-[#eadfc8]">Date</dt><dd>{form.date || "-"}</dd></div>
              </dl>
            </>
          )
        }
      >
        {sent ? (
          <div className="grid place-items-center py-10 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-gradient-to-b from-[#e6c675] to-[#c99a3b] text-[#2a0b13]"><CheckCircle2 className="size-8" aria-hidden="true" /></span>
            <h2 className="mt-6 font-display text-3xl text-[#2a0b13] sm:text-4xl">Booking request sent</h2>
            <p className="mt-2 max-w-sm text-sm text-stone-600">Thank you. We will check the landing site and send a quote to your email. For urgent dates call {CONTACT.phone}.</p>
            <Link to="/" className="mt-6 text-sm font-semibold text-[#2a0b13] underline">Back to home</Link>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <p className="text-xs font-semibold tracking-[0.25em] text-[#a8802a] uppercase">Helicopter booking form</p>
            <h2 className="mt-1 font-display text-3xl text-[#2a0b13] sm:text-4xl">Book your helicopter entry</h2>
            <p className="mt-1 text-sm text-stone-500">Nothing is charged now. We confirm permissions and the final quote first.</p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Input label="Your name" value={form.name} onChange={set("name")} error={errors.name} />
              <Input label="Email" type="email" value={form.email} onChange={set("email")} error={errors.email} />
              <Input label="Phone" type="tel" value={form.phone} onChange={set("phone")} error={errors.phone} />
              <Input label="Wedding date" type="date" min={today} value={form.date} onChange={set("date")} error={errors.date} />
              <Input label="City" value={form.city} onChange={set("city")} error={errors.city} />
              <Input label="Venue name" value={form.venue} onChange={set("venue")} error={errors.venue} />
              <div>
                <label htmlFor="heli-pack" className="mb-1.5 block text-[13px] font-medium text-stone-700">Package</label>
                <select id="heli-pack" value={form.packageId} onChange={set("packageId")} className="block h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-stone-900 outline-none focus:border-[#2a0b13] focus:ring-[3px] focus:ring-[#2a0b13]/10">
                  {helicopterPackages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <Input label="Passengers (1 to 4)" type="number" min="1" max="4" value={form.people} onChange={set("people")} error={errors.people} />
              <Textarea label="Anything else? (optional)" rows={4} value={form.note} onChange={set("note")} className="sm:col-span-2" />
            </div>
            <label className="mt-5 flex items-start gap-3 text-sm text-stone-700">
              <input type="checkbox" checked={agree} onChange={(e) => { setAgree(e.target.checked); setErrors((er) => ({ ...er, agree: undefined })); }} className="mt-0.5 size-4 accent-[#2a0b13]" />
              <span>I have read the conditions and rules above.</span>
            </label>
            {errors.agree && <p className="mt-1.5 text-xs text-red-700">{errors.agree}</p>}
            <Button type="submit" size="lg" loading={sending} className="mt-6 w-full">Send booking request</Button>
          </form>
        )}
      </BookingLayout>
    </>
  );
}
