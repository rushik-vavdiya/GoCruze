import { useState } from "react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import { Panel } from "./Detail.jsx";
import Button from "../ui/Button.jsx";
import Input from "../ui/Input.jsx";
import { formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

const DAY = 24 * 60 * 60 * 1000;
const today = () => new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10); // in India

// Same rule as the server: daily plan = half a day's rent per extra day, per-km plan = Rs 500 per extra day
const defaultPenaltyRupees = (booking) => (booking.pricingType === "daily" ? booking.ratePaise / 200 : 500);

// Admin: mark the car as returned. A late return adds rent for each extra day plus a penalty.
export default function ReturnPanel({ booking, onChange }) {
  const [returnDate, setReturnDate] = useState(today());
  const [penalty, setPenalty] = useState(String(defaultPenaltyRupees(booking)));
  const [saving, setSaving] = useState(false);

  const [again, setAgain] = useState(false); // the day was wrong
  const returned = !!booking.returnedOn && !again;
  const perKmNotEnded = booking.pricingType === "perKm" && (booking.finalPaise === null || booking.finalPaise === undefined);

  // Preview of the extra charge before saving
  const endDay = new Date(booking.endDate).getTime();
  const extraDays = Math.max(0, Math.round((new Date(`${returnDate}T00:00:00Z`).getTime() - endDay) / DAY));
  const extraRent = booking.pricingType === "daily" ? extraDays * booking.ratePaise : 0;
  const penaltyTotal = extraDays * Math.round(Number(penalty || 0) * 100);

  async function save() {
    setSaving(true);
    try {
      await bookingApi.returnCar(booking._id, { returnDate, penaltyPerDay: penalty === "" ? 0 : penalty });
      toast.success("Car marked as returned");
      setAgain(false);
      onChange();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (booking.status === "cancelled" || (booking.guided && booking.status === "confirmed" && !booking.agreedAt)) return null; // first both agree that the trip is finished

  if (returned) {
    return (
      <Panel title="Car return">
        <p className="text-sm text-stone-900">
          Returned on <strong>{new Date(booking.returnedOn).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</strong>.
        </p>
        {booking.extraDays > 0 ? (
          <p className="mt-2 text-sm text-red-700">
            {booking.extraDays} late {booking.extraDays === 1 ? "day" : "days"}: rent {formatRupees(booking.extraRentPaise)} + late charge {formatRupees(booking.penaltyPaise)}.
          </p>
        ) : (
          <p className="mt-2 text-sm text-emerald-700">It came back on time. No extra charge.</p>
        )}
        <Button variant="secondary" size="sm" className="mt-4" onClick={() => { setReturnDate(String(booking.returnedOn).slice(0, 10)); setPenalty(String((booking.penaltyPerDayPaise || 0) / 100)); setAgain(true); }}>Change the day</Button>
      </Panel>
    );
  }

  return (
    <Panel title="Car return" description="Choose the day the car came back. Late days are charged.">
      {perKmNotEnded ? (
        <p className="text-sm text-stone-600">First end the trip with the meter. Then you can return the car here.</p>
      ) : (
        <div className="space-y-4">
          <Input label="The car came back on" type="date" min={String(booking.startDate).slice(0, 10)} max={today()} value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
          <Input label="Late charge for each day (₹)" type="number" min="0" value={penalty} onChange={(e) => setPenalty(e.target.value)} hint="Used only if the car came back late." />
          {extraDays > 0 && (
            <div className="rounded-2xl bg-red-100 p-4 text-sm text-red-900">
              <p className="font-bold">{extraDays} {extraDays === 1 ? "day" : "days"} late</p>
              {extraRent > 0 && <p>Rent for late days: {formatRupees(extraRent)}</p>}
              <p>Late charge: {formatRupees(penaltyTotal)}</p>
              <p className="mt-1 font-bold">Added to bill: {formatRupees(extraRent + penaltyTotal)}</p>
            </div>
          )}
          <Button size="lg" className="w-full" onClick={save} loading={saving}>The car is back</Button>
        </div>
      )}
    </Panel>
  );
}
