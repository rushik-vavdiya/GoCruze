import { useState } from "react";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import toast from "react-hot-toast";
import { CONTACT } from "../config/app.js";
import Input from "../components/ui/Input.jsx";
import Button from "../components/ui/Button.jsx";
import Textarea from "../components/ui/Textarea.jsx";
import PageHero from "../components/pages/PageHero.jsx";
import { isPhone } from "../utils/validate.js";

const info = [
  { icon: Mail, label: "Email", value: CONTACT.email, href: `mailto:${CONTACT.email}` },
  { icon: Phone, label: "Phone", value: CONTACT.phone, href: `tel:${CONTACT.phone.replace(/\s/g, "")}` },
  { icon: MapPin, label: "Office", value: CONTACT.address },
  { icon: Clock, label: "Support hours", value: CONTACT.hours },
];

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [errors, setErrors] = useState({});

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  // There is no message endpoint on the server yet, so this opens the visitor's email app.
  const submit = (e) => {
    e.preventDefault();
    const found = {};
    if (form.name.trim().length < 2) found.name = "Enter your name";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) found.email = "Enter a valid email";
    if (form.phone && !isPhone(form.phone)) found.phone = "Enter a valid phone number";
    if (form.message.trim().length < 10) found.message = "Write at least 10 characters";
    setErrors(found);
    if (Object.keys(found).length) return;

    const body = `${form.message}\n\n— ${form.name}\n${form.email}${form.phone ? `\n${form.phone}` : ""}`;
    window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(`Message from ${form.name}`)}&body=${encodeURIComponent(body)}`;
    toast.success("Opening your email app");
  };

  return (
    <>
      <PageHero eyebrow="Contact" title="We would love to hear from you." text="Questions about a booking, a car or driving with us? Send a message or call." />
      <div className="mx-auto grid max-w-[1700px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
        <div>
          <ul className="space-y-4">
            {info.map(({ icon: Icon, label, value, href }) => (
              <li key={label} className="flex items-start gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700"><Icon className="size-5" /></span>
                <div>
                  <p className="text-xs font-medium tracking-wider text-stone-500 uppercase">{label}</p>
                  {href ? <a href={href} className="mt-0.5 block text-[15px] font-medium text-stone-900 hover:underline">{value}</a>
                        : <p className="mt-0.5 text-[15px] font-medium text-stone-900">{value}</p>}
                </div>
              </li>
            ))}
          </ul>
          <iframe
            title="Office location"
            loading="lazy"
            src={`https://www.google.com/maps?q=${encodeURIComponent(CONTACT.address)}&output=embed`}
            className="mt-6 h-64 w-full rounded-2xl border border-stone-200"
          />
        </div>

        <form onSubmit={submit} noValidate className="h-fit rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="font-display text-3xl text-stone-900">Send us a message</h2>
          <p className="mt-1 text-sm text-stone-500">Sending opens your email app with the message filled in.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Input label="Your name" value={form.name} onChange={set("name")} error={errors.name} />
            <Input label="Email" type="email" value={form.email} onChange={set("email")} error={errors.email} />
            <Input label="Phone (optional)" type="tel" value={form.phone} onChange={set("phone")} error={errors.phone} className="sm:col-span-2" />
            <Textarea
              label="Message"
              rows={6}
              value={form.message}
              onChange={set("message")}
              error={errors.message}
              className="sm:col-span-2"
            />
          </div>
          <Button type="submit" size="lg" className="mt-6 w-full">Send message</Button>
        </form>
      </div>
    </>
  );
}
