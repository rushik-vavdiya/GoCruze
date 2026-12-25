import { APP_NAME, CONTACT } from "../../config/app.js";
import { formatDate, formatRupees } from "../../utils/format.js";
import "./agreement.css";

const day = (value) => (value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "");
const time = (value = "") => {
  const [h, m] = value.split(":").map(Number);
  return Number.isNaN(h) ? "" : `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

const Facts = ({ rows }) => <dl className="agr-facts">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;

function Signature({ who, person, note }) {
  return (
    <div className="agr-box">
      <div className="agr-ink">{person?.signature && <img src={person.signature} alt={`Signature of ${person.name}`} />}</div>
      <p><b>{who}</b></p>
      <p>Name: {person?.name || "______________________"}</p>
      <p>Date: {person?.signedAt ? formatDate(person.signedAt) : "______________________"}</p>
      {note && <p><small>{note}</small></p>}
    </div>
  );
}

// The formal document, the same on screen and on paper
export default function AgreementDocument({ agreement }) {
  const d = agreement.details, driven = agreement.kind === "driver", perKm = d.pricingType === "perKm";
  return (
    <article className="agr-doc">
      <header className="agr-head">
        <div><p className="agr-brand"><i>G</i>oCruze</p><small>{CONTACT.address}</small><small>{CONTACT.phone} · {CONTACT.email}</small></div>
        <div className="agr-meta"><b>{agreement.number}</b><small>Rules version {agreement.termsVersion}</small><small>{agreement.office?.signedAt ? `Issued ${formatDate(agreement.office.signedAt)}` : "Not issued yet"}</small></div>
      </header>

      <h1>{agreement.title}</h1>
      <p>This agreement is made between <b>{APP_NAME}</b> (the company) and <b>{d.customerName}</b> (the customer) for the rental described below.</p>

      <h2>Customer</h2>
      <Facts rows={[["Name", d.customerName], ["Phone", d.customerPhone], ["Email", d.customerEmail], ["Booking number", `#${agreement.bookingId.slice(-6).toUpperCase()}`]]} />

      <h2>Vehicle and rental</h2>
      <Facts rows={[
        ["Car", d.car], ["Number plate", d.registration], ["Pickup date", day(d.startDate)], ["Return date", day(d.endDate)],
        ["Number of days", d.days], ["Pickup time", time(d.pickupTime)], [driven ? "Pickup place" : "Car brought to", d.pickupAddress], ["Pickup point", d.pickupPoint],
        ["Travel type", driven ? "With a GoCruze driver" : "Self drive"], ["Driver", driven ? d.driverName || "To be chosen" : ""], ["Car delivered by", driven ? "" : d.deliveredBy],
        ["Rate", `${formatRupees(d.ratePaise)} ${perKm ? "per km" : "per day"}`], ["Minimum charge", perKm ? formatRupees(d.minimumBlockPaise) : ""],
        ["Driver allowance", d.allowancePaise ? `${formatRupees(d.allowancePaise)} per day` : ""], [perKm ? "Estimated amount" : "Rental amount", formatRupees(d.estimatedPaise)],
      ]} />

      {agreement.sections.map((s, i) => (
        <section key={s.heading}>
          <h2>{i + 1}. {s.heading}</h2>
          <ol>{s.points.map((p) => <li key={p}>{p}</li>)}</ol>
        </section>
      ))}

      <h2>Declaration</h2>
      <p>I have read and understood these terms and agree to follow them.{agreement.acceptedAt ? ` Accepted online when booking on ${formatDate(agreement.acceptedAt)}.` : ""}</p>

      <div className="agr-sign">
        <Signature who={`For ${APP_NAME}`} person={agreement.office} />
        <Signature who="Customer" person={{ ...agreement.customer, name: agreement.customer?.name || d.customerName }} note={agreement.customer?.method === "paper" ? "Signed on the printed copy kept at the office." : ""} />
      </div>
    </article>
  );
}
