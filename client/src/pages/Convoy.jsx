import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, CarFront, CheckCircle2, Gauge, Undo2, Wallet } from "lucide-react";
import toast from "react-hot-toast";
import { CONTACT } from "../config/app.js";
import { carCount, convoyDefaults, convoySteps, packagePrice } from "../data/convoy.js";
import useServicePage from "../hooks/useServicePage.js";
import { BookingLayout, FormFooter, FormStep, GhostButton, HelpBox, PackagePicker, SummaryRow, GoldButton, Ornament, RoyalHero, SectionTitle, Steps, TermsSection } from "../components/royal/Royal.jsx";
import Input from "../components/ui/Input.jsx";
import Button from "../components/ui/Button.jsx";
import Textarea from "../components/ui/Textarea.jsx";
import { isPhone } from "../utils/validate.js";
import { formatRupees } from "../utils/format.js";
import { imageUrl } from "../utils/image.js";
import * as messageApi from "../api/message.api.js";
import * as carApi from "../api/car.api.js";
import { getErrorMessage, getFieldErrors } from "../utils/errors.js";

const rupees = (n) => formatRupees(n * 100);
// Banner photo (Unsplash): a row of black SUVs in golden light.
const heroPhoto = (w) => `https://images.unsplash.com/photo-1791656184170-1e9199a765f5?auto=format&fit=crop&w=${w}&q=80`;
const today = new Date().toISOString().slice(0, 10);

// Wedding convoy: royal ready-made packages. The customer picks a package, not a car count.
// The booking form goes to the admin Messages page with the topic "Wedding convoy".
export default function Convoy() {
  const content = useServicePage("convoy", convoyDefaults);
  const { cars: carList, packages: convoyPackages, conditions: convoyConditions, rules: convoyRules, extraKm: convoyExtraKm, extraHour: convoyExtraHour } = content;
  const convoyCars = Object.fromEntries(carList.map((c) => [c.id, c]));
  const priceOf = (p) => packagePrice(p, content);
  const [packageId, setPackageId] = useState("baraat");
  const [form, setForm] = useState({ name: "", email: "", phone: "", date: "", days: "1", city: "", pickup: "", note: "" });
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [photos, setPhotos] = useState({});

  // Car photos come from our own fleet, matched by car name.
  // Photos only: loaded after the page is shown, with the same request as the Cars page so it is shared from cache.
  useEffect(() => {
    let live = true;
    const load = () => carApi.getCars({ status: "available", all: true }).then((r) => {
      if (!live) return;
      const map = {};
      for (const car of r.items) {
        for (const def of carList) {
          if (!map[def.id] && def.keyword && car.displayName.toLowerCase().includes(def.keyword.toLowerCase()) && car.images?.[0]) map[def.id] = car.images[0].url;
        }
      }
      setPhotos(map);
    }).catch(() => {});
    const idle = window.requestIdleCallback ? window.requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 300);
    return () => { live = false; if (window.cancelIdleCallback && window.requestIdleCallback) window.cancelIdleCallback(idle); else clearTimeout(idle); };
  }, [carList]);

  const selected = convoyPackages.find((p) => p.id === packageId) || convoyPackages[0];
  const price = priceOf(selected);
  const days = Math.min(5, Math.max(1, Number(form.days) || 1));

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
    if (form.pickup.trim().length < 2) found.pickup = "Enter the pickup point";
    if (!agree) found.agree = "Please accept the conditions";
    setErrors(found);
    if (Object.keys(found).length) return;

    const cars = Object.entries(selected.cars).map(([id, n]) => `${n} x ${(convoyCars[id]?.name || id)}`).join(", ");
    const message = [
      "Wedding convoy booking",
      `Package: ${selected.name} (${carCount(selected)} cars: ${cars})`,
      `Date: ${form.date}, ${days} day(s)`,
      `City: ${form.city.trim()}`,
      `Pickup: ${form.pickup.trim()}`,
      `Price shown: ${rupees(price.total * days)} + GST`,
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
      <RoyalHero
        eyebrow="Wedding convoy"
        title="A procession"
        accent="fit for royalty."
        text="Fortuners, Scorpios, Thars and luxury cars arrive together, decorated with flowers and driven by uniformed chauffeurs. Choose a royal package and we handle the rest."
        image={heroPhoto(1600)}
        srcSet={`${heroPhoto(800)} 800w, ${heroPhoto(1600)} 1600w, ${heroPhoto(2400)} 2400w`}
      >
        <GoldButton href="#packages">View packages</GoldButton>
        <GhostButton href="#rules">Conditions & rules</GhostButton>
      </RoyalHero>

      <section id="packages" className="scroll-mt-20 bg-stone-100 py-16 sm:py-24">
        <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
          <SectionTitle eyebrow="Royal packages" title="Choose your convoy" text="Every package includes drivers, flower decoration and a bulk discount. Sample prices per day." />
          <ul className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {convoyPackages.map((p) => {
              const pr = priceOf(p);
              const active = p.id === selected.id;
              return (
                <li key={p.id} className={`relative flex flex-col rounded-[1.75rem] border p-6 transition ${active ? "border-amber-500 bg-stone-900 text-white shadow-2xl shadow-stone-900/30" : "border-amber-400/40 bg-white text-stone-900"}`}>
                  <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${p.featured ? "bg-gradient-to-b from-amber-300 to-amber-500 text-stone-900" : active ? "bg-white/10 text-amber-400" : "bg-amber-100 text-amber-800"}`}>{p.tag}</span>
                  <h3 className="mt-4 font-display text-3xl">{p.name}</h3>
                  <p className={`text-sm ${active ? "text-stone-300" : "text-stone-500"}`}>{carCount(p)} cars{p.discount ? ` · ${p.discount}% bulk saving` : ""}</p>
                  <p className="mt-4 font-display text-4xl text-amber-500">{rupees(pr.total)}<span className={`ml-1 font-sans text-sm ${active ? "text-stone-300" : "text-stone-500"}`}>/ day + GST</span></p>

                  <ul className="mt-5 space-y-2.5">
                    {Object.entries(p.cars).map(([id, n]) => (
                      <li key={id} className="flex items-center gap-3 text-sm">
                        <span className={`grid h-9 w-14 shrink-0 place-items-center overflow-hidden rounded-lg ${active ? "bg-white/10" : "bg-stone-100"}`}>
                          {photos[id] ? <img src={imageUrl(photos[id], 160)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /> : <CarFront className="size-4 opacity-50" aria-hidden="true" />}
                        </span>
                        <span className="flex-1">{(convoyCars[id]?.name || id)}</span>
                        <span className="font-semibold text-amber-500">× {n}</span>
                      </li>
                    ))}
                  </ul>
                  <ul className={`mt-5 space-y-1.5 border-t pt-4 text-sm ${active ? "border-white/10 text-stone-300" : "border-stone-100 text-stone-600"}`}>
                    {p.perks.map((x) => <li key={x} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden="true" />{x}</li>)}
                  </ul>
                  <button type="button" onClick={() => { setPackageId(p.id); document.getElementById("book")?.scrollIntoView({ behavior: "smooth" }); }}
                    className={`mt-auto min-h-12 rounded-full px-5 text-sm font-semibold transition ${active ? "bg-gradient-to-b from-amber-300 to-amber-500 text-stone-900 hover:brightness-110" : "border border-stone-900 text-stone-900 hover:bg-stone-900 hover:text-white"} mt-6`}>
                    {active ? "Selected, book now" : "Choose this package"}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-12 rounded-[1.75rem] border border-amber-400/50 bg-white p-7 text-center">
            <Ornament />
            <p className="mt-4 font-display text-2xl text-stone-900">Need a bus or traveller for your guests?</p>
            <p className="mx-auto mt-2 max-w-xl text-sm text-stone-600">Force Travellers and mini buses with a driver are in our Cars section, so you can book them like any other car.</p>
            <Link to="/cars?search=traveller" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-stone-900 px-6 text-sm font-semibold text-white transition hover:bg-stone-700">See travellers</Link>
          </div>
        </div>
      </section>

      <Steps steps={convoySteps} />

      <TermsSection
        highlights={[
          { icon: Wallet, value: "30%", label: "advance confirms your date" },
          { icon: Gauge, value: "100 km", label: "and 10 hours included per car, per day" },
          { icon: CalendarClock, value: "3 days", label: "before the wedding to pay the balance" },
          { icon: Undo2, value: "90%", label: "of the advance refunded if you cancel 7+ days before" },
        ]}
        conditions={convoyConditions}
        rules={convoyRules}
        note={`Extra km ₹${convoyExtraKm}/km and extra hours ₹${convoyExtraHour}/hour per car after 100 km and 10 hours.`}
      />

      <BookingLayout
        summary={
          !sent && (
            <>
              <p className="text-xs font-medium tracking-[0.16em] text-amber-400 uppercase">Your booking</p>
              <p className="mt-2 font-display text-3xl">{selected.name}</p>
              <p className="text-sm text-stone-400">{carCount(selected)} cars · {days} day{days === 1 ? "" : "s"}</p>
              <p className="mt-5 font-display text-4xl text-amber-400">{rupees(price.total * days)}</p>
              <p className="text-xs text-stone-400">+ 18% GST · sample price</p>
              <dl className="mt-5 space-y-2.5 border-t border-white/10 pt-4 text-sm">
                <SummaryRow label="Advance (30%)" value={rupees(Math.round(price.total * days * 0.3))} />
                <SummaryRow label="Date" value={form.date || "Not chosen"} />
                <SummaryRow label="Pickup" value={form.pickup || "Not added"} />
              </dl>
              <ul className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm text-stone-300">
                {Object.entries(selected.cars).map(([id, n]) => <li key={id} className="flex justify-between"><span>{(convoyCars[id]?.name || id)}</span><span className="text-amber-400">× {n}</span></li>)}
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
            <p className="mt-2 max-w-sm text-sm text-stone-600">Thank you. We will confirm the cars and send a final quote by email. For urgent dates call {CONTACT.phone}.</p>
            <Link to="/" className="mt-6 text-sm font-semibold text-stone-900 underline">Back to home</Link>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <FormStep n="1" title="Choose your package" hint="Want a different mix of cars? Tell us in step 3.">
              <PackagePicker value={selected.id} onChange={setPackageId}
                options={convoyPackages.map((p) => ({ id: p.id, name: p.name, meta: `${carCount(p)} cars${p.discount ? ` · ${p.discount}% bulk saving` : ""}`, price: `${rupees(priceOf(p).total)} / day` }))} />
              <Input label="Number of days (1 to 5)" type="number" min="1" max="5" value={form.days} onChange={set("days")} />
            </FormStep>

            <FormStep n="2" title="Your details" hint="Where we send the quote.">
              <Input label="Full name" value={form.name} onChange={set("name")} error={errors.name} autoComplete="name" />
              <Input label="Phone" type="tel" value={form.phone} onChange={set("phone")} error={errors.phone} autoComplete="tel" />
              <Input label="Email" type="email" value={form.email} onChange={set("email")} error={errors.email} autoComplete="email" className="sm:col-span-2" />
            </FormStep>

            <FormStep n="3" title="Wedding details" hint="Where and when the convoy should arrive.">
              <Input label="Wedding date" type="date" min={today} value={form.date} onChange={set("date")} error={errors.date} />
              <Input label="City" value={form.city} onChange={set("city")} error={errors.city} />
              <Input label="Pickup point" value={form.pickup} onChange={set("pickup")} error={errors.pickup} className="sm:col-span-2" />
              <Textarea label="Route, timings or changes to the package (optional)" rows={4} value={form.note} onChange={set("note")} className="sm:col-span-2" />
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
