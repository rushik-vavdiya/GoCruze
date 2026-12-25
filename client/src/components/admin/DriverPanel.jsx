import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Phone } from "lucide-react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import { Initials, Panel, showDate } from "./Detail.jsx";
import StatusBadge from "./StatusBadge.jsx";
import Button from "../ui/Button.jsx";
import SearchInput from "../ui/SearchInput.jsx";
import Skeleton from "../ui/Skeleton.jsx";
import { isStepped, ourPerson } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";
import { useLive } from "../../live/live.js";

const day = (value) => showDate(value, { timeZone: "UTC" });

// [status for the colour, words] for what a driver does on the days of this booking
const looks = {
  free: ["available", "Free"],
  ride: ["running", "On a ride now"],
  busy: ["pending", "Busy on these dates"],
  licence: ["rejected", "Licence ends too early"],
};

function DriverRow({ driver, chosen, saving, disabled, onChoose }) {
  const { state, ride, jobs } = driver;
  const [colour, words] = looks[state];
  const canTake = state === "free" || state === "ride";
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
      <Initials name={driver.name} />
      <div className="min-w-0 flex-1 basis-52 text-sm">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <p className="text-base font-bold break-words text-stone-900">{driver.name}</p>
          <StatusBadge status={colour} label={words} />
          {state !== "ride" && ride && <StatusBadge status={looks.ride[0]} label={looks.ride[1]} />}
        </div>
        <p className="mt-0.5 text-stone-600">{[driver.location, driver.phone, driver.stars && `${driver.stars} of 5 stars`].filter(Boolean).join(", ")}</p>
        {state === "free" && <p className="mt-0.5 text-stone-900">No other job on these dates.</p>}
        {state === "ride" && <p className="mt-0.5 text-stone-900">Driving {ride.car}, {ride.late ? `should have finished on ${day(ride.endDate)}` : `until ${day(ride.endDate)}`}. No other job on the dates of this booking.</p>}
        {state === "licence" && <p className="mt-0.5 text-stone-900">The licence is valid until {day(driver.licenceExpiry)}, before this trip is over.</p>}
        {jobs.map((job) => (
          <p key={job.bookingId} className="mt-0.5 text-stone-900">
            Job: <Link to={`/admin/bookings/${job.bookingId}`} className="font-bold underline underline-offset-4">{job.car}</Link>, {day(job.startDate)} to {day(job.endDate)}
          </p>
        ))}
      </div>
      {chosen
        ? <span className="px-2 text-sm font-bold text-stone-600">Chosen now</span>
        : canTake && <Button size="sm" aria-label={`Choose ${driver.name}`} loading={saving} disabled={disabled} onClick={onChoose} className="max-sm:w-full">Choose</Button>}
    </li>
  );
}

// The list of drivers for one booking, with the best one on top. onDone() runs after a driver was saved.
export function DriverPicker({ booking, onDone }) {
  const current = ourPerson(booking), self = isStepped(booking), first = !current && !self; // the first driver confirms the booking
  const [drivers, setDrivers] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(""); // id of the driver being saved

  const load = useCallback(() => {
    bookingApi.getBookingDrivers(booking._id)
      .then((r) => { setDrivers(r.items); setError(""); })
      .catch((err) => setError(getErrorMessage(err)));
  }, [booking._id]);
  useEffect(() => { load(); }, [load]);
  useLive(["bookings", "drivers"], load);

  async function save(driver) {
    setSaving(driver._id);
    try {
      await bookingApi.changeBookingDriver(booking._id, driver._id);
      toast.success(self ? `${driver.name} brings the car` : first ? `Confirmed. ${driver.name} drives this booking.` : `${driver.name} drives this booking`);
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
      load(); // somebody else may have taken this driver
      setSaving("");
    }
  }

  if (error) return <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-red-700">{error} <Button size="sm" variant="secondary" onClick={load}>Try again</Button></div>;
  if (!drivers) return <Skeleton className="h-32 w-full" />;
  if (drivers.length === 0) return <p className="text-sm text-stone-900">There is no driver who can take trips. Approve a driver or mark one as available in <Link to="/admin/drivers" className="font-bold underline underline-offset-4">Drivers</Link>.</p>;

  const text = search.trim().toLowerCase();
  const count = (state) => drivers.filter((d) => d.state === state).length;
  const best = drivers.find((d) => (d.state === "free" || d.state === "ride") && d._id !== current?._id); // the server sends the best first
  const others = drivers.filter((d) => d !== best && `${d.name} ${d.phone} ${d.location}`.toLowerCase().includes(text));
  return (
    <>
      {best ? (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-amber-400 p-4 text-stone-900">
          <Initials name={best.name} />
          <div className="min-w-0 flex-1 basis-44">
            <p className="text-sm">Best choice</p>
            <p className="text-lg leading-tight font-bold break-words">{best.name}</p>
            <p className="text-sm">{[best.state === "free" ? "Free on these dates" : `On a ride now, ${best.ride.late ? "should be back already" : `back on ${day(best.ride.endDate)}`}`, best.near && "at the same place as the car", best.stars && `${best.stars} of 5 stars`].filter(Boolean).join(", ")}</p>
          </div>
          <Button size="lg" className="max-sm:w-full" loading={saving === best._id} disabled={!!saving} onClick={() => save(best)}>{self ? "Send this driver" : first ? "Confirm with this driver" : "Take this driver"}</Button>
        </div>
      ) : <p className="text-sm font-bold text-red-700">No driver is free on these dates.</p>}
      {drivers.length > 1 && <p className="mt-4 text-sm text-stone-600">Or choose somebody else: {count("free")} free, {count("ride")} on a ride now, {count("busy")} busy on these dates</p>}
      {drivers.length > 6 && <SearchInput value={search} onChange={setSearch} placeholder="Name, phone or place" label="Search drivers" className="mt-3" />}
      <ul className="max-h-[26rem] divide-y divide-stone-200 overflow-y-auto" aria-label="Drivers">
        {others.map((d) => <DriverRow key={d._id} driver={d} chosen={d._id === current?._id} saving={saving === d._id} disabled={!!saving} onChoose={() => save(d)} />)}
      </ul>
      {text && others.length === 0 && <p className="py-4 text-sm text-stone-600">No driver found.</p>}
    </>
  );
}

// Admin: who drives this booking. Choose, change or remove the driver.
// `onChange()` reloads the booking after the driver was changed.
export default function DriverPanel({ booking, onChange, className }) {
  const current = ourPerson(booking), self = isStepped(booking); // self drive: who brings the car to the customer
  const [changing, setChanging] = useState(false);
  const [removing, setRemoving] = useState(false);
  const open = changing || !current;
  const stopped = current && (current.verification !== "verified" || current.status !== "active");

  async function remove() {
    if (!window.confirm(`Remove ${current.name}? ${self ? "Then nobody brings the car." : "The booking then waits for a new driver."}`)) return;
    setRemoving(true);
    try {
      await bookingApi.changeBookingDriver(booking._id, null);
      toast.success("Driver removed");
      setChanging(false);
      onChange();
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setRemoving(false); }
  }

  return (
    <Panel title={self ? "Who brings the car?" : current ? "Driver" : "Choose the driver"} className={className} description={open && self ? `One driver goes to the customer on ${day(booking.startDate)}, hands over the car and leaves. The customer and the driver get a message.` : open ? `Who drives from ${day(booking.startDate)} to ${day(booking.endDate)}?${current ? "" : " Your choice confirms the booking, and the customer and the driver get a message."}` : undefined}>
      {current && (
        <div className="flex flex-wrap items-center gap-4">
          <Initials name={current.name} />
          <div className="min-w-0 flex-1 basis-40">
            <p className="text-base font-bold break-words text-stone-900">{current.name}</p>
            {current.phone && <a href={`tel:${current.phone}`} className="inline-flex min-h-8 items-center gap-1.5 text-sm text-stone-900 underline underline-offset-4"><Phone className="size-4" aria-hidden="true" /> {current.phone}</a>}
          </div>
          <div className="flex flex-wrap gap-2.5 max-sm:w-full max-sm:*:flex-1">
            <Button variant="secondary" size="sm" disabled={removing} onClick={() => setChanging(!changing)}>{changing ? "Keep this driver" : "Change driver"}</Button>
            <Button variant="danger" size="sm" loading={removing} onClick={remove}>Remove</Button>
          </div>
        </div>
      )}
      {stopped && <p className="mt-3 text-sm font-bold text-red-700">This driver is not available any more. Please choose another one.</p>}
      {open && <div className={current ? "mt-5 border-t border-stone-200 pt-5" : ""}><DriverPicker booking={booking} onDone={() => { setChanging(false); onChange(); }} /></div>}
    </Panel>
  );
}
