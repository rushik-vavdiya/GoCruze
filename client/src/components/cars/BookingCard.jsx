import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as agreementApi from "../../api/agreement.api.js";
import * as bookingApi from "../../api/booking.api.js";
import TermsDialog from "../agreement/TermsDialog.jsx";
import { useAuth } from "../../context/AuthContext.js";
import useAuthModal from "../../hooks/useAuthModal.js";
import { plural, showDay, timeText, today } from "../../storefront/fleet.js";
import { Field, FileDrop } from "../../storefront/forms.jsx";
import { Sum } from "../../storefront/ui.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import { formatRupees } from "../../utils/format.js";
import { PAPERS, smallPaper } from "../../utils/papers.js";
import { TIMES, tripPrice } from "../../utils/tripPrice.js";
import DatePicker from "../ui/DatePicker.jsx";
import { useLive } from "../../live/live.js";

const key = (value) => String(value).slice(0, 10);
const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || "");

function DateField({ label, value, error, ...rest }) {
  return (
    <div className="field">
      <span>{label}</span>
      <DatePicker value={value} {...rest} trigger={({ open, toggle }) => <button type="button" className={`date-btn${value ? " has" : ""}`} aria-label={`${label}: ${value ? showDay(value) : "choose a date"}`} aria-expanded={open} aria-invalid={!!error} onClick={toggle}>{value ? showDay(value) : "Choose date"}</button>} />
      <p className="err" role="alert">{error}</p>
    </div>
  );
}

// Booking form for one car. `search` can carry from, to and drive from the car list. onPrice tells the page the chosen plan.
export default function BookingCard({ car, search = "", onPrice }) {
  const { user } = useAuth();
  const { openAuth } = useAuthModal();
  const navigate = useNavigate();
  const form = useRef(null);
  const asked = useMemo(() => new URLSearchParams(search), [search]);
  const active = (car.plans || []).filter((p) => p.isActive);
  const ways = [...new Set(active.map((p) => p.drivingOption))].sort((a) => (a === "self" ? -1 : 1));

  const [by, setBy] = useState(ways.includes(asked.get("drive")) ? asked.get("drive") : ways[0] || "self");
  const [type, setType] = useState("");
  const [from, setFrom] = useState(isDate(asked.get("from")) && asked.get("from") >= today() ? asked.get("from") : "");
  const [to, setTo] = useState(from && isDate(asked.get("to")) && asked.get("to") >= from ? asked.get("to") : "");
  const [time, setTime] = useState("10:00");
  const [address, setAddress] = useState("");
  const [share, setShare] = useState(false);
  const [km, setKm] = useState("");
  const [note, setNote] = useState("");
  const [booked, setBooked] = useState([]);
  const [papers, setPapers] = useState({}); // licence and ID, only for this booking
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [terms, setTerms] = useState(null); // the rental rules of both kinds
  const [accepted, setAccepted] = useState(""); // "self-2": kind and version the customer accepted
  const [reading, setReading] = useState(false);

  const plans = active.filter((p) => p.drivingOption === by).sort((a) => (a.pricingType === "daily" ? -1 : 1));
  const plan = plans.find((p) => p.pricingType === type) || plans[0], daily = plan?.pricingType === "daily";
  const open = !car.availability || car.availability === "available";
  useEffect(() => { onPrice?.(plan); }, [plan, onPrice]);

  const loadBooked = useCallback(() => bookingApi.getBookedDates(car._id).then((r) => setBooked(r.items)).catch(() => {}), [car._id]);
  useEffect(() => { loadBooked(); }, [loadBooked]);
  useLive([`dates-${car._id}`], loadBooked); // somebody else just took some days
  const isTaken = (d) => booked.some((b) => d >= key(b.startDate) && d <= key(b.endDate));
  const clash = !!from && !!to && booked.some((b) => key(b.startDate) <= to && key(b.endDate) >= from);

  const dist = Math.max(0, Number(km) || 0);
  const { days, least, allowance, total } = tripPrice(plan, from, to, dist);

  const loadTerms = useCallback(() => agreementApi.getTerms().then((r) => setTerms(r.terms)).catch(() => {}), []);
  useEffect(() => { loadTerms(); }, [loadTerms]);
  const rules = terms?.[by], agreed = !!rules && accepted === `${by}-${rules.version}`;

  const clear = (name) => setErrors((e) => ({ ...e, [name]: "", all: "" }));
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const found = { from: from ? "" : "Choose a pickup date", to: to ? "" : "Choose a return date", address: address.trim().length > 1 ? "" : by === "driver" ? "Enter where the driver should pick you up" : "Enter where we should bring the car" };
    if (by === "self" && user) for (const [kind, title] of PAPERS) found[kind] = papers[kind] ? "" : `Add your ${title === "Photo ID" ? "photo ID" : title.toLowerCase()}`;
    if (user) found.agreed = agreed ? "" : "Read and accept the rental agreement";
    setErrors(found);
    if (Object.values(found).some(Boolean) || clash) {
      requestAnimationFrame(() => form.current?.querySelector("[aria-invalid=true]")?.focus());
      return;
    }
    // Come back to this car with the same choices
    if (!user) return openAuth("login", { from: `/cars/${car._id}?${new URLSearchParams({ from, to, drive: by })}` });

    setBusy(true);
    try {
      const files = by === "self" ? { licence: await smallPaper(papers.licence), idProof: await smallPaper(papers.idProof) } : {};
      const { booking } = await bookingApi.createBooking({
        carId: car._id, startDate: from, endDate: to, drivingOption: by, pricingType: plan.pricingType, pickupTime: time, note,
        pickupAddress: address, shareLocation: share, ...files, agreed: true, termsVersion: rules.version,
        ...(!daily && dist > 0 ? { estimatedKm: dist } : {}),
      });
      navigate("/bookings/success", { replace: true, state: { booking, car: { _id: car._id, displayName: car.displayName, image: car.images?.[0]?.url || "", location: car.locationId?.name || "", address: car.locationId?.address || null } } });
    } catch (err) {
      setErrors({ all: err.response || err.isAxiosError ? getErrorMessage(err) : err.message });
      setBusy(false);
      loadBooked();
      loadTerms(); // the rules may have changed
    }
  };

  const each = `× ${plural(days, "day")}`;
  return (
    <form className="panel buy" id="buy" ref={form} onSubmit={submit} noValidate>
      <div><h2>Book this car</h2><p className="hint">Pick your dates and time. You pay at our office.</p></div>
      {!open && <p className="demo">{car.availability === "in_service" ? "This car is in service right now." : "This car is not available for booking right now."}</p>}
      {ways.length > 1 ? (
        <fieldset className="mode" id="mode"><legend className="vh">How do you want to travel?</legend>{ways.map((w) => <label key={w}><input type="radio" name="by" value={w} checked={w === by} onChange={() => { setBy(w); setType(""); }} /><span>{w === "self" ? "Self drive" : "With driver"}</span></label>)}</fieldset>
      ) : <p className="hint">{by === "driver" ? "This car always comes with a driver." : "This car is for self drive."}</p>}
      <div className="plans" id="plans" role="group" aria-label="Price plan">
        {plans.map((p) => <label key={p.pricingType}><input type="radio" name="plan" checked={p === plan} onChange={() => setType(p.pricingType)} /><b>{formatRupees(p.ratePaise)}</b>{p.pricingType === "daily" ? "a day" : `per km${p.minimumBlockPaise ? `, from ${formatRupees(p.minimumBlockPaise)}` : ""}`}</label>)}
      </div>
      <div className="two">
        <DateField label="Pickup date" value={from} error={errors.from} min={today()} isDisabled={isTaken} onChange={(v) => { setFrom(v); if (to && v > to) setTo(""); clear("from"); }} />
        <DateField label="Return date" align="right" value={to} error={errors.to} min={from || today()} rangeStart={from} isDisabled={isTaken} onChange={(v) => { setTo(v); clear("to"); }} />
      </div>
      <p className="err" id="clash" role="alert">{clash && "Some of these days are already booked. Please choose other dates."}</p>
      <label className="field"><span>Pickup time</span><select name="time" value={time} onChange={(e) => setTime(e.target.value)}>{TIMES.map((t) => <option key={t} value={t}>{timeText(t)}</option>)}</select></label>
      <Field as="textarea" label={by === "driver" ? "Where should the driver pick you up?" : "Where should we bring the car?"} name="address" rows={2} maxLength={200} placeholder="House, area or landmark, and city" value={address} error={errors.address} onChange={(e) => { setAddress(e.target.value); clear("address"); }} />
      <label className="tick"><input type="checkbox" name="share" checked={share} onChange={(e) => setShare(e.target.checked)} /> <span>{by === "driver" ? "Share my live location with the driver on the trip day" : "Share my live location on the first day, so you find me"}</span></label>
      {plan && !daily && <label className="field"><span>Estimated distance in km (optional)</span><input type="number" name="km" min="0" max="100000" inputMode="numeric" placeholder="250" value={km} onChange={(e) => setKm(e.target.value)} /></label>}
      <label className="field"><span>Note for us (optional)</span><textarea name="note" rows={2} maxLength={500} style={{ minHeight: 76 }} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      {by === "self" && (user ? (
        <fieldset className="paper-pick"><legend>Your licence and ID</legend>
          <p className="hint">You drive yourself, so we check both before we confirm. Only our office sees them. We do not save them for the next booking.</p>
          {PAPERS.map(([kind, title, hint]) => <FileDrop key={kind} name={kind} file={papers[kind] && `${title} added`} text={title} hint={papers[kind] ? "Tap to choose another one" : hint} error={errors[kind]} disabled={busy} onPick={(file, problem) => { setPapers((p) => ({ ...p, [kind]: file })); setErrors((x) => ({ ...x, [kind]: problem, all: "" })); }} />)}
        </fieldset>
      ) : <p className="hint">You drive yourself, so you add a photo of your driving licence and your ID after you sign in.</p>)}
      <Sum id="sum" aria-live="polite" rows={!plan || !days ? [] : [
        daily ? [`${formatRupees(plan.ratePaise)} ${each}`, formatRupees(plan.ratePaise * days)] : null,
        !daily && dist > 0 && [`${dist} km × ${formatRupees(plan.ratePaise)}`, formatRupees(Math.round(dist * plan.ratePaise))],
        !daily && ["Minimum charge", formatRupees(least)],
        allowance > 0 && [`Driver allowance ${each}`, formatRupees(allowance)],
        [daily ? "Total" : "Estimate", formatRupees(total), true],
      ]} />
      {plan && !daily && days > 0 && <p className="hint">The final bill depends on the kilometres driven.</p>}
      <div className="agree-row">
        <button type="button" className="btn line wide" disabled={!rules} aria-invalid={!!errors.agreed} onClick={() => setReading(true)}>{agreed ? "✓ Rental agreement accepted" : `Read the ${by === "driver" ? "driver ride" : "self drive"} agreement`}</button>
        <p className="hint">{by === "self" ? "Damage to the car while you drive is your cost." : "Our driver is responsible for driving damage. Damage by passengers is your cost."}</p>
        <p className="err" role="alert">{errors.agreed}</p>
      </div>
      <TermsDialog open={reading} onClose={() => setReading(false)} terms={rules} onAccept={() => { setAccepted(`${by}-${rules.version}`); setReading(false); clear("agreed"); }} />
      <button className="btn big wide" id="go" type="submit" disabled={busy || !open || !plan}>{busy ? (by === "self" ? "Sending your photos…" : "Please wait…") : user ? "Book now" : "Sign in to book"}</button>
      <p className="err" role="alert">{errors.all}</p>
    </form>
  );
}
