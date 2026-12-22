import { useEffect, useId, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarDays, ChevronDown } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.js";
import useAuthModal from "../../hooks/useAuthModal.js";
import * as bookingApi from "../../api/booking.api.js";
import * as documentApi from "../../api/document.api.js";
import DatePicker, { formatDay } from "../ui/DatePicker.jsx";
import Button from "../ui/Button.jsx";
import { formatRupees, planLabel } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

const DAY = 24 * 60 * 60 * 1000;
const day = (text) => new Date(`${text}T00:00:00Z`).getTime();
const dateKey = (value) => String(value).slice(0, 10);

function DateButton({ label, value, placeholder, open, toggle }) {
  return (
    <button type="button" onClick={toggle} aria-expanded={open}
      className={`flex w-full items-center gap-3 rounded-xl border bg-white px-3 py-2.5 text-left transition-all duration-200 hover:border-stone-400 hover:shadow-sm ${open ? "border-stone-900 ring-[3px] ring-stone-900/10" : "border-stone-200"}`}>
      <CalendarDays className="size-4 text-stone-400" />
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium tracking-wider text-stone-500 uppercase">{label}</span>
        <span className={`block truncate text-sm ${value ? "font-medium text-stone-900" : "text-stone-400"}`}>{value ? formatDay(value) : placeholder}</span>
      </span>
      <ChevronDown className={`size-4 text-stone-400 transition ${open ? "rotate-180" : ""}`} />
    </button>
  );
}

// Pickup times from 6:00 to 22:00, every 30 minutes
const TIMES = [];
for (let h = 6; h <= 22; h++) {
  TIMES.push(`${String(h).padStart(2, "0")}:00`);
  if (h < 22) TIMES.push(`${String(h).padStart(2, "0")}:30`);
}
const timeLabel = (t) => {
  const h = Number(t.slice(0, 2));
  return `${h % 12 || 12}:${t.slice(3)} ${h < 12 ? "AM" : "PM"}`;
};
const fieldClass = "w-full rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10";

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || "");

// Booking form for one car. `search` can carry from, to and drive from the car list.
export default function BookingCard({ car, search = "" }) {
  const { user } = useAuth();
  const { openAuth } = useAuthModal();
  const navigate = useNavigate();
  const query = new URLSearchParams(search);
  const fieldId = useId();

  const options = useMemo(() => [...new Set((car.plans || []).filter((p) => p.isActive).map((p) => p.drivingOption))], [car]);
  const askedDrive = query.get("drive");
  const [driving, setDriving] = useState(options.includes(askedDrive) ? askedDrive : options[0] || "self");
  const [planType, setPlanType] = useState("");
  const todayStart = new Date().toISOString().slice(0, 10);
  const askedFrom = isDate(query.get("from")) && query.get("from") >= todayStart ? query.get("from") : "";
  const askedTo = isDate(query.get("to")) && askedFrom && query.get("to") >= askedFrom ? query.get("to") : "";
  const [start, setStart] = useState(askedFrom);
  const [end, setEnd] = useState(askedTo);
  const [booked, setBooked] = useState([]);
  const [saving, setSaving] = useState(false);
  const [estimatedKm, setEstimatedKm] = useState("");
  const [pickupTime, setPickupTime] = useState("10:00");
  const [pickupAddress, setPickupAddress] = useState("");
  const [note, setNote] = useState("");
  const [docKinds, setDocKinds] = useState(null); // kinds of documents the customer has uploaded

  const plans = (car.plans || []).filter((p) => p.isActive && p.drivingOption === driving);
  const plan = plans.find((p) => p.pricingType === planType) || plans[0];
  const bookable = car.availability === "available";
  const today = new Date().toISOString().slice(0, 10);

  // Which documents does this customer already have? (a rejected file does not count)
  useEffect(() => {
    if (!user) return setDocKinds(null);
    documentApi
      .getMyDocuments()
      .then((r) => setDocKinds(r.items.filter((d) => d.ownerType === "user" && d.reviewStatus !== "rejected").map((d) => d.kind)))
      .catch(() => setDocKinds([]));
  }, [user]);
  const needDocs = driving === "self" && user && docKinds && !(docKinds.includes("licence") && docKinds.includes("idProof"));

  const loadBooked = () => bookingApi.getBookedDates(car._id).then((r) => setBooked(r.items)).catch(() => {});
  useEffect(() => { loadBooked(); }, [car._id]); // eslint-disable-line react-hooks/exhaustive-deps

  // A day is taken if it falls inside any booked range
  const isTaken = (key) => booked.some((b) => key >= dateKey(b.startDate) && key <= dateKey(b.endDate));
  // The chosen range must not contain a taken day
  const rangeHasTaken = start && end && booked.some((b) => dateKey(b.startDate) <= end && dateKey(b.endDate) >= start);

  const days = start && end ? Math.round((day(end) - day(start)) / DAY) + 1 : 0;
  const km = Math.max(0, Number(estimatedKm) || 0);
  const kmMinimum = plan ? plan.minimumBlockPaise || plan.ratePaise : 0;
  const total = !plan || !days ? 0
    : plan.pricingType === "daily" ? days * (plan.ratePaise + (plan.allowancePaise || 0))
    : Math.max(kmMinimum, Math.round(km * plan.ratePaise)) + (plan.allowancePaise || 0) * days;

  const pickStart = (value) => { setStart(value); if (end && value && end < value) setEnd(""); };

  const book = async () => {
    if (!user) return openAuth("login");
    if (!start || !end) return toast.error("Choose pickup and return dates");
    if (rangeHasTaken) return toast.error("Some of these dates are already booked");
    if (needDocs) return toast.error("Upload your licence and ID proof first");
    if (driving === "driver" && !pickupAddress.trim()) return toast.error("Enter the address where the driver should pick you up");

    setSaving(true);
    try {
      const result = await bookingApi.createBooking({ carId: car._id, startDate: start, endDate: end, drivingOption: driving, pricingType: plan.pricingType, pickupTime, note, ...(driving === "driver" ? { pickupAddress } : {}), ...(plan.pricingType === "perKm" && km > 0 ? { estimatedKm: km } : {}) });
      navigate("/bookings/success", {
        replace: true,
        state: {
          booking: result.booking,
          car: {
            _id: car._id,
            displayName: car.displayName,
            image: car.images?.[0]?.url || "",
            location: car.locationId?.name || "",
            address: car.locationId?.address || null,
          },
        },
      });
    } catch (error) {
      toast.error(getErrorMessage(error));
      loadBooked();
    } finally {
      setSaving(false);
    }
  };

  return (
    <aside className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-[0_18px_50px_-28px_rgba(28,25,23,0.35)] sm:p-6">
      <div className="flex items-start justify-between gap-3 pr-8">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-stone-900">Book this car</h2>
          <p className="mt-1 text-sm text-stone-500">Pick your dates and pickup time. You pay at our office.</p>
        </div>
      </div>

      {!bookable && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          {car.availability === "in_service" ? "This car is in service right now." : "This car is not available for booking right now."}
        </p>
      )}

      {options.length > 1 && (
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-stone-100 p-1">
          {options.map((o) => (
            <button key={o} type="button" onClick={() => { setDriving(o); setPlanType(""); }}
              className={`rounded-md py-2 text-sm font-medium transition ${driving === o ? "bg-white text-stone-900 shadow-sm" : "text-stone-500"}`}>
              {o === "self" ? "Self drive" : "With driver"}
            </button>
          ))}
        </div>
      )}

      {plans.length > 1 && (
        <div className="mt-5 grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Price type">
          {plans.map((p) => (
            <label
              key={p.pricingType}
              className={`relative flex min-h-[76px] cursor-pointer flex-col justify-center rounded-2xl border px-3.5 py-3 transition-all duration-200 ${
                plan === p
                  ? "border-stone-900 bg-stone-900 text-white shadow-md"
                  : "border-stone-200 bg-stone-50/70 text-stone-700 hover:border-stone-300 hover:bg-white hover:shadow-sm"
              }`}
            >
              <span className="flex items-center gap-2 text-xs font-medium">
                <input type="radio" name={`plan-${fieldId}`} checked={plan === p} onChange={() => setPlanType(p.pricingType)} className={`size-3.5 ${plan === p ? "accent-amber-400" : "accent-stone-900"}`} />
                {p.pricingType === "daily" ? "Daily rate" : "Per km"}
              </span>
              <span className="mt-1 pl-5 text-base font-semibold">{planLabel(p)}</span>
            </label>
          ))}
        </div>
      )}
      {plans.length === 1 && <p className="mt-4 text-2xl font-semibold text-stone-900">{planLabel(plans[0])}</p>}

      <div className="mt-5 space-y-2">
        <DatePicker value={start} onChange={pickStart} min={today} isDisabled={isTaken}
          trigger={(t) => <DateButton label="Pickup date" placeholder="Choose date" value={start} {...t} />} />
        <DatePicker value={end} onChange={setEnd} min={start || today} rangeStart={start} isDisabled={isTaken}
          trigger={(t) => <DateButton label="Return date" placeholder="Choose date" value={end} {...t} />} />
      </div>
      {rangeHasTaken && <p className="mt-2 text-xs text-red-700">Some days in this range are already booked.</p>}

      <div className="mt-4 space-y-3">
        <div>
          <label htmlFor={`pickup-time-${fieldId}`} className="mb-1.5 block text-[13px] font-medium text-stone-700">Pickup time</label>
          <select id={`pickup-time-${fieldId}`} value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} className={`${fieldClass} h-11`}>
            {TIMES.map((t) => <option key={t} value={t}>{timeLabel(t)}</option>)}
          </select>
        </div>
        {driving === "driver" && (
          <div>
            <label htmlFor={`pickup-address-${fieldId}`} className="mb-1.5 block text-[13px] font-medium text-stone-700">Where should the driver pick you up?</label>
            <textarea id={`pickup-address-${fieldId}`} rows={2} maxLength={200} value={pickupAddress} onChange={(e) => setPickupAddress(e.target.value)} placeholder="House / area / landmark, city" className={`${fieldClass} py-2.5`} />
          </div>
        )}
        <div>
          <label htmlFor={`note-${fieldId}`} className="mb-1.5 block text-[13px] font-medium text-stone-700">Note for us <span className="font-normal text-stone-400">(optional)</span></label>
          <textarea id={`note-${fieldId}`} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Trip plan, number of people, anything we should know" className={`${fieldClass} py-2.5`} />
        </div>
      </div>

      {needDocs && (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
          Self-drive needs your <strong>driving licence</strong> and <strong>ID proof</strong>.{" "}
          <Link to="/documents" className="font-semibold underline">Upload them here</Link>, then come back to book.
        </div>
      )}

      {plan?.pricingType === "perKm" && (
        <div className="mt-4 rounded-2xl border border-amber-100 bg-amber-50/50 p-3.5">
          <label htmlFor={`estimated-km-${fieldId}`} className="mb-1.5 block text-[13px] font-medium text-stone-700">Estimated distance (km)</label>
          <input
            id={`estimated-km-${fieldId}`}
            type="number"
            min="0"
            max="100000"
            inputMode="numeric"
            value={estimatedKm}
            onChange={(e) => setEstimatedKm(e.target.value)}
            placeholder="e.g. 250"
            className="h-11 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10"
          />
          <p className="mt-1.5 text-xs text-stone-500">Optional. It helps estimate the price. You pay for the kilometres actually driven.</p>
        </div>
      )}

      {plan && days > 0 && (
        <dl className="mt-5 space-y-2 border-t border-stone-100 pt-4 text-sm">
          {plan.pricingType === "daily" ? (
            <>
              <div className="flex justify-between text-stone-600"><dt>{planLabel(plan)} × {days} {days === 1 ? "day" : "days"}</dt><dd>{formatRupees(plan.ratePaise * days)}</dd></div>
              {plan.allowancePaise > 0 && <div className="flex justify-between text-stone-600"><dt>Driver allowance × {days}</dt><dd>{formatRupees(plan.allowancePaise * days)}</dd></div>}
            </>
          ) : (
            <>
              {km > 0 && (
                <div className="flex justify-between text-stone-600"><dt>{km} km × {formatRupees(plan.ratePaise)}</dt><dd>{formatRupees(Math.round(km * plan.ratePaise))}</dd></div>
              )}
              <div className="flex justify-between text-stone-600"><dt>Minimum charge</dt><dd>{formatRupees(kmMinimum)}</dd></div>
              {plan.allowancePaise > 0 && <div className="flex justify-between text-stone-600"><dt>Driver allowance × {days}</dt><dd>{formatRupees(plan.allowancePaise * days)}</dd></div>}
            </>
          )}
          <div className="flex justify-between text-base font-semibold text-stone-900"><dt>{plan.pricingType === "daily" ? "Total" : "Estimate"}</dt><dd>{formatRupees(total)}</dd></div>
          {plan.pricingType === "perKm" && <p className="text-xs text-stone-500">Final bill depends on kilometres driven.</p>}
        </dl>
      )}

      <Button size="lg" className="mt-5 w-full rounded-xl shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md" loading={saving} disabled={!bookable || !plan || !!rangeHasTaken || !!needDocs} onClick={book}>
        {user ? "Book now" : "Log in to book"}
      </Button>
    </aside>
  );
}
