import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import * as bookingApi from "../../api/booking.api.js";
import * as documentApi from "../../api/document.api.js";
import { useAuth } from "../../context/AuthContext.js";
import useAuthModal from "../../hooks/useAuthModal.js";
import { plural, showDay, timeText, today } from "../../storefront/fleet.js";
import { Field } from "../../storefront/forms.jsx";
import { Sum } from "../../storefront/ui.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import { formatRupees } from "../../utils/format.js";
import DatePicker from "../ui/DatePicker.jsx";

const day = (text) => new Date(`${text}T00:00:00Z`).getTime();
const key = (value) => String(value).slice(0, 10);
const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || "");
const TIMES = Array.from({ length: 33 }, (_, i) => `${String(6 + (i >> 1)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`); // 6 am to 10 pm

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
  const [km, setKm] = useState("");
  const [note, setNote] = useState("");
  const [booked, setBooked] = useState([]);
  const [kinds, setKinds] = useState(null); // documents this customer has sent
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const plans = active.filter((p) => p.drivingOption === by).sort((a) => (a.pricingType === "daily" ? -1 : 1));
  const plan = plans.find((p) => p.pricingType === type) || plans[0], daily = plan?.pricingType === "daily";
  const open = !car.availability || car.availability === "available";
  useEffect(() => { onPrice?.(plan); }, [plan, onPrice]);

  // A rejected document does not count
  useEffect(() => {
    if (!user) return setKinds(null);
    let live = true;
    documentApi.getMyDocuments()
      .then((r) => live && setKinds(r.items.filter((d) => d.ownerType === "user" && d.reviewStatus !== "rejected").map((d) => d.kind)))
      .catch(() => live && setKinds(null)); // the server checks again when booking
    return () => { live = false; };
  }, [user]);
  const needDocs = by === "self" && !!user && !!kinds && !(kinds.includes("licence") && kinds.includes("idProof"));

  const loadBooked = useCallback(() => bookingApi.getBookedDates(car._id).then((r) => setBooked(r.items)).catch(() => {}), [car._id]);
  useEffect(() => { loadBooked(); }, [loadBooked]);
  const isTaken = (d) => booked.some((b) => d >= key(b.startDate) && d <= key(b.endDate));
  const clash = !!from && !!to && booked.some((b) => key(b.startDate) <= to && key(b.endDate) >= from);

  // Same sums as the server
  const days = from && to ? Math.round((day(to) - day(from)) / 864e5) + 1 : 0, dist = Math.max(0, Number(km) || 0);
  const least = plan ? plan.minimumBlockPaise || plan.ratePaise : 0, allowance = (plan?.allowancePaise || 0) * days;
  const total = plan && days ? (daily ? days * plan.ratePaise : Math.max(least, Math.round(dist * plan.ratePaise))) + allowance : 0;

  const clear = (name) => setErrors((e) => ({ ...e, [name]: "", all: "" }));
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const found = { from: from ? "" : "Choose a pickup date", to: to ? "" : "Choose a return date", address: by === "driver" && address.trim().length < 2 ? "Enter where the driver should pick you up" : "" };
    setErrors(found);
    if (found.from || found.to || found.address || clash) {
      requestAnimationFrame(() => form.current?.querySelector("[aria-invalid=true]")?.focus());
      return;
    }
    // Come back to this car with the same choices
    if (!user) return openAuth("login", { from: `/cars/${car._id}?${new URLSearchParams({ from, to, drive: by })}` });
    if (needDocs) return form.current.querySelector("#papers a").focus();

    setBusy(true);
    try {
      const { booking } = await bookingApi.createBooking({
        carId: car._id, startDate: from, endDate: to, drivingOption: by, pricingType: plan.pricingType, pickupTime: time, note,
        ...(by === "driver" ? { pickupAddress: address } : {}),
        ...(!daily && dist > 0 ? { estimatedKm: dist } : {}),
      });
      navigate("/bookings/success", { replace: true, state: { booking, car: { _id: car._id, displayName: car.displayName, image: car.images?.[0]?.url || "", location: car.locationId?.name || "", address: car.locationId?.address || null } } });
    } catch (err) {
      setErrors({ all: getErrorMessage(err) });
      setBusy(false);
      loadBooked();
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
      {by === "driver" && <Field as="textarea" label="Where should the driver pick you up?" name="address" rows={2} maxLength={200} placeholder="House, area or landmark, and city" value={address} error={errors.address} onChange={(e) => { setAddress(e.target.value); clear("address"); }} />}
      {plan && !daily && <label className="field"><span>Estimated distance in km (optional)</span><input type="number" name="km" min="0" max="100000" inputMode="numeric" placeholder="250" value={km} onChange={(e) => setKm(e.target.value)} /></label>}
      <label className="field"><span>Note for us (optional)</span><textarea name="note" rows={2} maxLength={500} style={{ minHeight: 76 }} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      {needDocs && <p className="demo" id="papers">Self drive needs your driving licence and ID proof. <Link to="/documents">Add your documents</Link>, then come back to book.</p>}
      <Sum id="sum" aria-live="polite" rows={!plan || !days ? [] : [
        daily ? [`${formatRupees(plan.ratePaise)} ${each}`, formatRupees(plan.ratePaise * days)] : null,
        !daily && dist > 0 && [`${dist} km × ${formatRupees(plan.ratePaise)}`, formatRupees(Math.round(dist * plan.ratePaise))],
        !daily && ["Minimum charge", formatRupees(least)],
        allowance > 0 && [`Driver allowance ${each}`, formatRupees(allowance)],
        [daily ? "Total" : "Estimate", formatRupees(total), true],
      ]} />
      {plan && !daily && days > 0 && <p className="hint">The final bill depends on the kilometres driven.</p>}
      <button className="btn big wide" id="go" type="submit" disabled={busy || !open || !plan}>{busy ? "Please wait…" : user ? "Book now" : "Sign in to book"}</button>
      <p className="err" role="alert">{errors.all}</p>
    </form>
  );
}
