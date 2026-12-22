import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, ChevronDown, MapPin, Moon, Search, ShieldCheck, SteeringWheel, User } from "lucide-react";
import { getLocations } from "../../api/location.api.js";
import DatePicker, { formatDay } from "../ui/DatePicker.jsx";

const options = [
  { id: "self", label: "Self drive", icon: SteeringWheel },
  { id: "driver", label: "With driver", icon: User },
];

// One search field: small label on top, big input below, icon on the left.
function Field({ label, icon: Icon, children, className = "" }) {
  return (
    <label className={`group flex cursor-text items-center gap-3 rounded-2xl px-4 py-3 transition hover:bg-stone-100 focus-within:bg-stone-100 focus-within:ring-2 focus-within:ring-amber-400 ${className}`}>
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700">
        <Icon className="size-[18px]" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium tracking-wider text-stone-500 uppercase">{label}</span>
        {children}
      </span>
    </label>
  );
}

// A field that opens the calendar popup
function DateField({ label, value, onChange, min, rangeStart, placeholder, align, className = "" }) {
  return (
    <DatePicker
      value={value}
      onChange={onChange}
      min={min}
      rangeStart={rangeStart}
      align={align}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className={`flex h-full w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-amber-500 ${open ? "bg-stone-100 ring-2 ring-amber-400" : ""} ${className}`}
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700">
            <CalendarDays className="size-[18px]" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-medium tracking-wider text-stone-500 uppercase">{label}</span>
            <span className={`mt-0.5 block truncate text-[15px] ${value ? "font-medium text-stone-900" : "text-stone-400"}`}>
              {value ? formatDay(value) : placeholder}
            </span>
          </span>
          <ChevronDown className={`size-4 shrink-0 text-stone-400 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
      )}
    />
  );
}

const input = "mt-0.5 block w-full bg-transparent text-[15px] font-medium text-stone-900 outline-none placeholder:font-normal placeholder:text-stone-400";

function dayCount(from, to) {
  if (!from || !to) return 0;
  return Math.max(1, Math.round((new Date(to) - new Date(from)) / 86400000));
}

// Home search bar. Sends driving option, location and dates to /cars in the address.
export default function BookingBar() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("self");
  const [location, setLocation] = useState("");
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [places, setPlaces] = useState([]);
  const today = new Date().toISOString().slice(0, 10);
  const days = dayCount(pickup, dropoff);

  // Real pickup points for the suggestions list
  useEffect(() => {
    getLocations({ limit: 100 })
      .then((r) => setPlaces(r.items.filter((l) => l.active !== false)))
      .catch(() => {});
  }, []);

  const pick = (day) => {
    setPickup(day);
    if (dropoff && day && dropoff < day) setDropoff("");
  };

  function submit(event) {
    event.preventDefault();
    const query = new URLSearchParams({ drive: mode });
    const text = location.trim();
    const match = places.find((l) => l.name.toLowerCase() === text.toLowerCase());
    if (match) query.set("location", match._id);
    else if (text) query.set("search", text);
    if (pickup) query.set("from", pickup);
    if (dropoff) query.set("to", dropoff);
    navigate(`/cars?${query}`);
  }

  return (
    <form onSubmit={submit} className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-white/15 bg-white/10 p-1 backdrop-blur-md" role="group" aria-label="Driving option">
          {options.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              aria-pressed={mode === id}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium transition ${
                mode === id ? "bg-amber-400 text-stone-900 shadow" : "text-white/80 hover:text-white"
              }`}
            >
              <Icon className="size-4" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
        <p className="hidden items-center gap-2 text-[13px] text-white/80 md:flex">
          <ShieldCheck className="size-4 text-amber-400" aria-hidden="true" /> Free cancellation · Insurance included · No hidden fees
        </p>
      </div>

      <div className="grid gap-1 rounded-[28px] bg-white p-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)] sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto] lg:items-stretch lg:gap-0 lg:rounded-full lg:p-2.5 lg:[&>*:not(:last-child):not(:first-child)]:border-l lg:[&>*:not(:last-child):not(:first-child)]:border-stone-200">
        <Field label="Pickup location" icon={MapPin} className="sm:col-span-2 lg:col-span-1 lg:rounded-full">
          <input
            className={input}
            list="pickup-points"
            placeholder="City, airport or area"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            autoComplete="off"
          />
          <datalist id="pickup-points">
            {places.map((l) => (
              <option key={l._id} value={l.name}>{l.address.city}</option>
            ))}
          </datalist>
        </Field>
        <DateField label="Pickup date" placeholder="Add date" value={pickup} onChange={pick} min={today} />
        <DateField label="Return date" placeholder="Add date" value={dropoff} onChange={setDropoff} min={pickup || today} rangeStart={pickup} align="right" />
        <button
          type="submit"
          className="mt-1 inline-flex min-h-[3.75rem] items-center justify-center gap-2 rounded-full bg-stone-900 px-9 text-[15px] font-semibold text-white transition hover:bg-amber-400 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:col-span-2 lg:col-span-1 lg:mt-0 lg:ml-2"
        >
          <Search className="size-[18px]" aria-hidden="true" /> Search cars
        </button>
      </div>

      {days > 0 && (
        <p className="mt-3 flex items-center gap-2 text-[13px] text-white/80">
          <Moon className="size-4 text-amber-400" aria-hidden="true" />
          Trip length: <span className="font-medium text-white">{days} {days === 1 ? "day" : "days"}</span>
        </p>
      )}
    </form>
  );
}
