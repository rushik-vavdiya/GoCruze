import { Link } from "react-router-dom";
import { requestWedding } from "../api/wedding.api.js";
import { CONTACT } from "../config/app.js";
import { TEL, today } from "./fleet.js";
import { Done, Field, OK, Submit, Tick, useForm, usePrefill } from "./forms.jsx";
import PhoneField from "./PhoneField.jsx";
import { HelpBox, Sum } from "./ui.jsx";
import { useState } from "react";

/* The booking request for a convoy or a helicopter. It reaches the admin under Wedding bookings.
   packs: [{ id, name, lines }]   count / place: { label, ... } the two fields that differ
   side(values): { title, line, price, rows }   booking(values): { kind, package, details, shownPrice } what was chosen */
export default function WeddingForm({ packs, pack, onPick, count, place, noteLabel, side, booking, doneText }) {
  const [sent, setSent] = useState(false);
  const f = useForm(
    { count: count.start, name: "", phone: "", email: "", date: "", city: "", place: "", note: "", agree: false },
    {
      count: (v) => (Number.isInteger(+v) && +v >= 1 && +v <= count.max ? "" : count.error),
      name: OK.name, phone: OK.phone, email: OK.email,
      date: OK.future("Choose the wedding date"), city: OK.need("Enter the city"), place: OK.need(place.error),
      agree: OK.yes("Please accept the conditions"),
    }
  );
  usePrefill(f);
  const box = side(f.values);
  const submit = f.submit(async (v) => {
    await requestWedding({ ...booking(v), count: +v.count, date: v.date, city: v.city.trim(), place: v.place.trim(), name: v.name.trim(), email: v.email.trim(), phone: v.phone, note: v.note.trim() });
    setSent(true);
  });

  return (
    <section className="wrap gap end" id="book">
      <div className="head"><h2>Your booking</h2><p>This is a request. Nothing is charged until we confirm the final quote.</p></div>
      <div className="order">
        <div className="panel" id="orderBox">
          {sent ? <Done title="Booking request sent" text={<>{doneText} For urgent dates call <a href={TEL}>{CONTACT.phone}</a>.</>}><Link className="btn big" to="/">Back to home</Link></Done> : (
            <form className="stack" id="order" ref={f.form} onSubmit={submit} noValidate style={{ gap: "2rem" }}>
              <fieldset className="stack"><legend>Choose your package</legend>
                <div className="packs">{packs.map((p) => <label key={p.id}><input type="radio" name="pack" value={p.id} checked={p.id === pack} onChange={() => onPick(p.id)} /><b>{p.name}</b>{p.lines[0]}<br />{p.lines[1]}</label>)}</div>
                <Field label={count.label} type="number" min="1" max={count.max} inputMode="numeric" {...f.bind("count")} />
              </fieldset>
              <fieldset><legend>Your details</legend><div className="two">
                <Field label="Full name" autoComplete="name" {...f.bind("name")} />
                <PhoneField label="Mobile number" {...f.bind("phone")} />
                <Field all label="Email" type="email" autoComplete="email" {...f.bind("email")} />
              </div></fieldset>
              <fieldset><legend>Wedding details</legend><div className="two">
                <Field label="Wedding date" type="date" min={today()} {...f.bind("date")} />
                <Field label="City" {...f.bind("city")} />
                <Field all label={place.label} {...f.bind("place")} />
                <Field all as="textarea" label={noteLabel} rows={4} maxLength={2000} {...f.bind("note")} />
              </div></fieldset>
              <Tick {...f.bind("agree")}>I have read the <a href="#rules">conditions and rules</a>.</Tick>
              <Submit busy={f.busy} failed={f.failed}>Send booking request</Submit>
            </form>
          )}
        </div>
        <aside className="panel side"><h3>{box.title}</h3><p>{box.line}</p><p className="con-price"><b>{box.price}</b> + 18% GST</p><Sum rows={box.rows} /><HelpBox /></aside>
      </div>
    </section>
  );
}
