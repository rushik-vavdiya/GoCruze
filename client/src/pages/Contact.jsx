import { useState } from "react";
import { ArrowUpRight, CheckCircle2, Clock, Mail, MapPin, Phone } from "lucide-react";
import toast from "react-hot-toast";
import { CONTACT } from "../config/app.js";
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
      <section className="relative overflow-hidden bg-stone-950 text-white">
        <div className="pointer-events-none absolute -top-32 right-0 size-[28rem] rounded-full bg-amber-400/10 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-[1700px] px-5 py-16 sm:px-8 sm:py-24">
          <p className="text-xs font-medium tracking-[0.18em] text-amber-400 uppercase">Contact</p>
          <h1 className="mt-4 max-w-4xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">Let us help you get on the road.</h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-stone-300">
            Questions about a booking, a car or driving with us? Write to us or call. A real person will reply.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1700px] gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
        {/* Ways to reach us: plain rows, no boxes */}
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase">Get in touch</p>
          <h2 className="mt-4 font-display text-4xl leading-[1.1] text-stone-900 sm:text-5xl">Talk to a human, any day of the week.</h2>
          <ul className="mt-10 divide-y divide-stone-200 border-y border-stone-200">
            {channels.map(({ icon: Icon, label, value, href }) => {
              const body = (
                <>
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-stone-900 text-amber-400"><Icon className="size-5" aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-medium tracking-wider text-stone-500 uppercase">{label}</span>
                    <span className="mt-0.5 block text-[15px] font-medium break-words text-stone-900">{value}</span>
                  </span>
                  {href && <ArrowUpRight className="size-5 shrink-0 text-stone-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-stone-900" aria-hidden="true" />}
                </>
              );
              return (
                <li key={label}>
                  {href ? (
                    <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="group flex items-center gap-4 py-5">{body}</a>
                  ) : (
                    <div className="flex items-center gap-4 py-5">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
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
        <div className="relative overflow-hidden rounded-[2rem] ring-1 ring-stone-900/10">
          <iframe
            title="Office location"
            loading="lazy"
            src={`https://www.google.com/maps?q=${encodeURIComponent(CONTACT.address)}&output=embed`}
            className="h-80 w-full sm:h-[26rem]"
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
