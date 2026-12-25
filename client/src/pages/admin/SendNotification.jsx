import { useState } from "react";
import toast from "react-hot-toast";
import { Bell } from "lucide-react";
import * as notificationApi from "../../api/notification.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import Section from "../../components/admin/Section.jsx";
import Button from "../../components/ui/Button.jsx";
import Choice from "../../components/ui/Choice.jsx";
import Input from "../../components/ui/Input.jsx";
import Select from "../../components/ui/Select.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import { getErrorMessage } from "../../utils/errors.js";

const TO = [{ value: "all", label: "Everybody" }, { value: "customers", label: "Customers" }, { value: "drivers", label: "Drivers" }, { value: "one", label: "One person" }];
const PAGES = [["/", "Home page"], ["/cars", "All cars"], ["/trips", "Group trips"], ["/bookings", "My trips"], ["/helicopter", "Helicopter"], ["/convoy", "Wedding convoy"], ["/contact", "Contact"]].map(([value, label]) => ({ value, label }));
const EMPTY = { to: "all", email: "", title: "", text: "", link: "/" };

// The admin writes a notification. It shows in the bell of these people, and as a push where they allowed it.
export default function SendNotification() {
  const [form, setForm] = useState(EMPTY), [errors, setErrors] = useState({}), [sending, setSending] = useState(false);
  const set = (name) => (value) => { setForm((f) => ({ ...f, [name]: value?.target ? value.target.value : value })); setErrors((e) => ({ ...e, [name]: "" })); };
  const who = form.to === "one" ? form.email.trim() || "one person" : TO.find((t) => t.value === form.to).label.toLowerCase();

  async function send(e) {
    e.preventDefault();
    const wrong = {
      ...(form.to === "one" && !/^\S+@\S+\.\S+$/.test(form.email.trim()) && { email: "Enter the email of the account" }),
      ...(form.title.trim().length < 3 && { title: "Write a title" }),
      ...(form.text.trim().length < 3 && { text: "Write the message" }),
    };
    setErrors(wrong);
    if (Object.keys(wrong).length) return;
    if (!window.confirm(`Send "${form.title.trim()}" to ${who}?`)) return;
    setSending(true);
    try {
      const { email, ...rest } = form;
      const { people, devices } = await notificationApi.sendNotification(form.to === "one" ? { ...rest, email: email.trim() } : rest);
      toast.success(`Sent to ${people} ${people === 1 ? "account" : "accounts"}, ${devices} with push on`);
      setForm((f) => ({ ...EMPTY, to: f.to, email: f.email }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={send} noValidate className="mx-auto max-w-[820px] space-y-4">
      <PageHeader title="Send a notification" description="It shows in the bell on the website, and on the phone or computer of everyone who allowed it." />
      <Section title="Who gets it?">
        <Choice options={TO} value={form.to} onChange={set("to")} />
        {form.to === "one" && <Input className="mt-4" label="Email of the account *" type="email" value={form.email} onChange={set("email")} error={errors.email} />}
      </Section>
      <Section title="What does it say?">
        <div className="space-y-4">
        <Input label="Title *" value={form.title} onChange={set("title")} maxLength={80} error={errors.title} placeholder="New cars in Ahmedabad" />
        <Textarea label="Message *" rows={3} value={form.text} onChange={set("text")} maxLength={200} error={errors.text} placeholder="Two new SUVs are ready to book this weekend." />
        <Select label="Page that opens on a click" options={PAGES} value={form.link} onChange={set("link")} />
        </div>
      </Section>
      <Section title="How it looks">
        <div className="flex items-start gap-3.5 rounded-2xl bg-stone-100 p-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-400 text-stone-900"><Bell className="size-5" aria-hidden="true" /></span>
          <div className="min-w-0 break-words"><p className="text-base font-bold text-stone-900">{form.title || "Title"}</p><p className="text-sm text-stone-600">{form.text || "Message"}</p></div>
        </div>
      </Section>
      <Button type="submit" size="lg" loading={sending} className="w-full sm:w-auto">Send notification</Button>
    </form>
  );
}
