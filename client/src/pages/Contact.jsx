import { useState } from "react";
import { Link } from "react-router-dom";
import { sendMessage } from "../api/message.api.js";
import { CONTACT } from "../config/app.js";
import { useAuth } from "../context/AuthContext.js";
import { TEL, useTitle } from "../storefront/fleet.js";
import { Done, Field, OK, Submit, useForm, usePrefill } from "../storefront/forms.jsx";
import PhoneField from "../storefront/PhoneField.jsx";
import { PageHero } from "../storefront/scenes.jsx";
import { Pick } from "../storefront/ui.jsx";

const TOPICS = ["Booking", "Pricing", "Trips", "Helicopter & convoy", "Driving with us", "Something else"];
const STEPS = [["Send your message", "Pick a topic and tell us what you need."], ["We read it the same day", "Our team looks at every message during support hours."], ["You get a reply by email", "Signed-in customers also see it in My messages. Usually within 24 hours, often much sooner."]];

function Write() {
  const { user } = useAuth();
  const [topic, setTopic] = useState(TOPICS[0]);
  const [sent, setSent] = useState(false);
  const f = useForm({ name: "", email: "", phone: "", message: "" }, { name: OK.name, email: OK.email, phone: (v) => (v ? OK.phone(v) : ""), message: (v) => (v.trim().length < 10 ? "Write at least 10 characters" : "") });
  usePrefill(f);
  const submit = f.submit(async (v) => { await sendMessage({ ...v, email: v.email.trim(), topic }); f.set("message", ""); setSent(true); });
  if (sent) return <Done title="Message sent" text={user ? "Our team usually answers within 24 hours. You get the answer by email and in My messages." : "Our team replies by email, usually within 24 hours."}>{user && <Link className="btn big" to="/messages">Open my messages</Link>}{" "}<button type="button" className={`btn big${user ? " line" : ""}`} onClick={() => setSent(false)}>Write another message</button></Done>;
  return (
    <form className="stack" id="write" ref={f.form} onSubmit={submit} noValidate>
      <h2>Send us a message</h2>
      <Pick label="What is it about?" value={topic} onChange={setTopic} options={TOPICS.map((t) => [t, t])} />
      <div className="two">
        <Field label="Your name" autoComplete="name" {...f.bind("name")} />
        <Field label="Email" type="email" autoComplete="email" {...f.bind("email")} />
        <PhoneField all label="Mobile number (optional)" {...f.bind("phone")} />
        <Field all as="textarea" label="Message" rows={6} maxLength={3000} {...f.bind("message")} />
      </div>
      <Submit busy={f.busy} failed={f.failed}>Send message</Submit>
    </form>
  );
}

export default function Contact() {
  useTitle("Contact");
  return (
    <>
      <PageHero car="swift" scene="swift">
        <h1>Let us help you get on the road</h1>
        <p className="lead">Questions about a booking, a car or driving with us? Write to us or call. A real person will reply.</p>
      </PageHero>
      <div className="wrap ways4">
        <a href={`mailto:${CONTACT.email}`}><span>Email us</span><b>{CONTACT.email}</b></a>
        <a href={TEL}><span>Call us</span><b>{CONTACT.phone}</b></a>
        <a href="#office"><span>Visit us</span><b>{CONTACT.address.split(", ").slice(0, 2).join(", ")}</b></a>
        <div><span>Support hours</span><b>Every day, 7 am to 10 pm</b></div>
      </div>
      <section className="wrap gap join">
        <div>
          <h2>Talk to a human, any day of the week</h2>
          <ol className="num">{STEPS.map(([title, text]) => <li key={title}>{title}<p>{text}</p></li>)}</ol>
          <div className="urgent"><p>On a trip right now?</p><a href={TEL}>{CONTACT.phone}</a><p>Roadside help and replacement cars, day or night.</p></div>
          <p style={{ marginTop: "1.4rem" }}>Looking for a quick answer? <Link to="/faq"><b>Read the FAQ</b></Link></p>
        </div>
        <div className="panel" id="writeBox"><Write /></div>
      </section>
      <section className="wrap gap end" id="office"><div className="office"><iframe title="Map of the GoCruze office" loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(CONTACT.address)}&output=embed`} /><div className="map-tag"><div><h3>Head office</h3><p>{CONTACT.address}</p></div></div></div></section>
    </>
  );
}
