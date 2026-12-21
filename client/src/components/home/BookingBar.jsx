import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, ChevronDown, MapPin, Search, SteeringWheel, User } from "lucide-react";
import DatePicker, { formatDay } from "../ui/DatePicker.jsx";

const options = [
  { id: "self", label: "Self drive", icon: SteeringWheel },
  { id: "driver", label: "With driver", icon: User },
];

// One search field: small label on top, big input below, icon on the left.
function Field({ label, icon: Icon, children, className = "" }) {
  return (
    <label className={`group flex cursor-text items-center gap-3 rounded-xl px-4 py-3 transition hover:bg-stone-50 focus-within:bg-stone-50 ${className}`}>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700">
        <Icon className="size-[18px]" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-medium tracking-wider text-stone-500 uppercase">{label}</span>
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
          className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-amber-500 ${open ? "bg-stone-50" : ""} ${className}`}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700">
            <CalendarDays className="size-[18px]" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-medium tracking-wider text-stone-500 uppercase">{label}</span>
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

// Home search bar. Sends driving option, location and dates to /cars in the address.
export default function BookingBar() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("self");
  const [location, setLocation] = useState("");
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const today = new Date().toISOString().slice(0, 10);

  const pick = (day) => {
    setPickup(day);
    if (dropoff && day && dropoff < day) setDropoff("");
  };

  function submit(event) {
    event.preventDefault();
    const query = new URLSearchParams({ drive: mode });
    if (location.trim()) query.set("search", location.trim());
    if (pickup) query.set("from", pickup);
    if (dropoff) query.set("to", dropoff);
    navigate(`/cars?${query}`);
  }

  return (
    <form
      onSubmit={submit}
      className="mx-auto max-w-[1700px] rounded-2xl border border-stone-200 bg-white p-2 shadow-[0_30px_60px_-20px_rgba(28,25,23,0.45)]"
    >
      <div className="flex gap-1 px-2 pt-1.5 pb-1" role="group" aria-label="Driving option">
        {options.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            aria-pressed={mode === id}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition ${
              mode === id ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Icon className="size-3.5" aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto] lg:items-center lg:gap-0">
        <Field label="Pickup location" icon={MapPin} className="sm:col-span-2 lg:col-span-1">
          <input className={input} placeholder="City, airport or area" value={location} onChange={(e) => setLocation(e.target.value)} />
        </Field>
        <DateField
          label="Pickup date"
          placeholder="Add date"
          value={pickup}
          onChange={pick}
          min={today}
          className="lg:rounded-none lg:border-l lg:border-stone-200"
        />
        <DateField
          label="Return date"
          placeholder="Add date"
          value={dropoff}
          onChange={setDropoff}
          min={pickup || today}
          rangeStart={pickup}
          align="right"
          className="lg:rounded-none lg:border-l lg:border-stone-200"
        />
        <button
          type="submit"
          className="inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-amber-400 px-8 text-[15px] font-semibold text-stone-900 transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900 sm:col-span-2 lg:col-span-1 lg:ml-3"
        >
          <Search className="size-[18px]" aria-hidden="true" /> Search cars
        </button>
      </div>
    </form>
  );
}
