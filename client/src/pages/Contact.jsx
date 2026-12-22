import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CheckCircle2, Clock, HelpCircle, Mail, MapPin, Phone } from "lucide-react";
import toast from "react-hot-toast";
import { CONTACT } from "../config/app.js";
import { pageImages } from "../data/images.js";
import Input from "../components/ui/Input.jsx";
import Button from "../components/ui/Button.jsx";
import Textarea from "../components/ui/Textarea.jsx";
import { isPhone } from "../utils/validate.js";
import * as messageApi from "../api/message.api.js";
import { getErrorMessage, getFieldErrors } from "../utils/errors.js";

const channels = [
  { icon: Mail, label: "Email us", value: CONTACT.email, href: `mailto:${CONTACT.email}` },
  { icon: Phone, label: "Call us", value: CONTACT.phone, href: `tel:${CONTACT.phone.replace(/\s/g, "")}` },
  { icon: MapPin, label: "Visit us", value: CONTACT.address, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTACT.address)}` },
  { icon: Clock, label: "Support hours", value: CONTACT.hours },
];

const topics = ["Booking", "Pricing", "Driving with us", "Something else"];

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [topic, setTopic] = useState(topics[0]);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (form.name.trim().length < 2) found.name = "Enter your name";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) found.email = "Enter a valid email";
    if (form.phone && !isPhone(form.phone)) found.phone = "Enter a valid phone number";
    if (form.message.trim().length < 10) found.message = "Write at least 10 characters";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSending(true);
    try {
      await messageApi.sendMessage({ ...form, topic });
      setSent(true);
      setForm({ name: "", email: "", phone: "", message: "" });
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <section className="relative isolate overflow-hidden bg-stone-950 text-white">
        <div className="absolute inset-0 -z-10 lg:left-auto lg:w-[60%] lg:[mask-image:linear-gradient(to_right,transparent,#000_45%)]">
          <img src={pageImages.contact} alt="" fetchPriority="high" decoding="async" className="h-full w-full object-cover opacity-50 lg:opacity-100" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950 via-stone-950/20 to-stone-950/50" />
        <div className="absolute -top-40 -left-40 -z-10 size-[34rem] rounded-full bg-amber-500/15 blur-[130px]" />
        <div className="mx-auto max-w-[1700px] px-5 pt-16 pb-32 sm:px-8 sm:pt-24 sm:pb-40">
          <p className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] text-amber-400 uppercase">
            <span className="h-px w-8 bg-amber-400" aria-hidden="true" /> Contact
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">
            Let us help you get <span className="italic text-amber-400">on the road.</span>
          </h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-stone-300">
            Questions about a booking, a car or driving with us? Write to us or call. A real person will reply.
          </p>
        </div>
      </section>

      {/* Contact cards overlap the bottom of the hero */}
      <section className="relative z-10 mx-auto -mt-20 max-w-[1700px] px-5 sm:-mt-24 sm:px-8">
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {channels.map(({ icon: Icon, label, value, href }) => {
            const body = (
              <>
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-700 transition group-hover:bg-amber-400 group-hover:text-stone-900"><Icon className="size-5" aria-hidden="true" /></span>
                <span className="mt-5 block text-xs font-medium tracking-wider text-stone-500 uppercase">{label}</span>
                <span className="mt-1 block text-[15px] font-semibold break-words text-stone-900">{value}</span>
                {href && <ArrowUpRight className="absolute top-5 right-5 size-5 text-stone-300 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-stone-900" aria-hidden="true" />}
              </>
            );
            const card = "group relative block h-full rounded-3xl bg-white p-6 shadow-[0_24px_50px_-30px_rgba(28,25,23,0.5)] ring-1 ring-stone-900/5 transition duration-300";
            return (
              <li key={label}>
                {href ? (
                  <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={`${card} hover:-translate-y-1`}>{body}</a>
                ) : (
                  <div className={card}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mx-auto grid max-w-[1700px] gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase"><span className="h-px w-8 bg-amber-500" aria-hidden="true" /> Get in touch</p>
          <h2 className="mt-4 font-display text-4xl leading-[1.1] text-stone-900 sm:text-5xl">Talk to a human, any day of the week.</h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-stone-600">
            Pick a topic, tell us a little and we will get back to you by email. For anything urgent on a trip, call our 24/7 line.
          </p>
          <div className="mt-8 rounded-3xl bg-stone-900 p-6 text-white">
            <p className="text-xs font-medium tracking-wider text-amber-400 uppercase">On a trip right now?</p>
            <p className="mt-2 font-display text-3xl">{CONTACT.phone}</p>
            <p className="mt-1 text-sm text-stone-400">Roadside help and replacement cars, day or night.</p>
          </div>

          <div className="mt-4 rounded-3xl bg-white p-6 ring-1 ring-stone-900/5">
            <h3 className="font-display text-2xl text-stone-900">What happens next</h3>
            <ol className="mt-5 space-y-5">
              {[
                ["Send your message", "Pick a topic and tell us what you need."],
                ["We read it the same day", "Our team looks at every message during support hours."],
                ["You get a reply by email", "Usually within 24 hours, often much sooner."],
              ].map(([title, text], i) => (
                <li key={title} className="flex gap-4">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-amber-100 text-sm font-semibold text-amber-700">{i + 1}</span>
                  <div>
                    <p className="text-sm font-semibold text-stone-900">{title}</p>
                    <p className="mt-0.5 text-sm text-stone-600">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <Link to="/faq" className="group mt-4 flex items-center gap-4 rounded-3xl bg-amber-50 p-5 ring-1 ring-amber-200/60 transition hover:bg-amber-100">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-amber-400 text-stone-900"><HelpCircle className="size-5" aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-stone-900">Looking for a quick answer?</span>
              <span className="block text-sm text-stone-600">Booking, pricing and trip questions are answered in our FAQ.</span>
            </span>
            <ArrowRight className="size-5 shrink-0 text-stone-500 transition group-hover:translate-x-1 group-hover:text-stone-900" aria-hidden="true" />
          </Link>
        </div>

        {/* The form sits on a single soft sheet */}
        {sent ? (
          <div className="grid h-fit place-items-center rounded-[2rem] bg-white p-10 text-center shadow-[0_30px_70px_-40px_rgba(28,25,23,0.45)] ring-1 ring-stone-900/5 sm:p-16">
            <span className="grid size-16 place-items-center rounded-full bg-amber-400 text-stone-900"><CheckCircle2 className="size-8" aria-hidden="true" /></span>
            <h2 className="mt-6 font-display text-3xl text-stone-900 sm:text-4xl">Message sent</h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-stone-600">Thank you. Our team will reply to your email soon.</p>
            <Button variant="secondary" className="mt-7" onClick={() => setSent(false)}>Send another message</Button>
          </div>
        ) : (
        <form onSubmit={submit} noValidate className="h-fit rounded-[2rem] bg-white p-6 shadow-[0_30px_70px_-40px_rgba(28,25,23,0.45)] ring-1 ring-stone-900/5 sm:p-10">
          <h2 className="font-display text-3xl text-stone-900 sm:text-4xl">Send us a message</h2>
          <p className="mt-1 text-sm text-stone-500">We will reply to the email address you enter.</p>

          <fieldset className="mt-7">
            <legend className="text-sm font-medium text-stone-700">What is it about?</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {topics.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTopic(t)}
                  aria-pressed={topic === t}
                  className={`min-h-11 rounded-full border px-4 text-sm font-medium transition ${
                    topic === t ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 text-stone-700 hover:border-stone-500"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Input label="Your name" value={form.name} onChange={set("name")} error={errors.name} />
            <Input label="Email" type="email" value={form.email} onChange={set("email")} error={errors.email} />
            <Input label="Phone (optional)" type="tel" value={form.phone} onChange={set("phone")} error={errors.phone} className="sm:col-span-2" />
            <Textarea label="Message" rows={6} value={form.message} onChange={set("message")} error={errors.message} className="sm:col-span-2" />
          </div>
          <Button type="submit" size="lg" loading={sending} className="mt-7 w-full">Send message</Button>
        </form>
        )}
      </section>

      {/* Full-width map */}
      <section className="mx-auto max-w-[1700px] px-5 pb-16 sm:px-8 sm:pb-24">
        <div className="relative h-80 w-full overflow-hidden rounded-[2rem] ring-1 ring-stone-900/10 sm:h-[26rem]">
          <iframe
            title="Office location"
            loading="lazy"
            src={`https://www.google.com/maps?q=${encodeURIComponent(CONTACT.address)}&output=embed`}
            width="100%"
            height="100%"
            style={{ border: 0 }}
            className="absolute inset-0 block size-full"
          />
          <div className="pointer-events-none absolute bottom-4 left-4 max-w-[16rem] rounded-2xl bg-stone-900/90 p-4 text-white backdrop-blur sm:bottom-6 sm:left-6 sm:max-w-xs sm:p-5">
            <p className="text-xs font-medium tracking-wider text-amber-400 uppercase">Head office</p>
            <p className="mt-1 text-sm leading-relaxed text-stone-200">{CONTACT.address}</p>
          </div>
        </div>
      </section>
    </>
  );
}
