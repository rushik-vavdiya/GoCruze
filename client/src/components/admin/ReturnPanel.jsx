import { useState } from "react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import { Panel } from "./Detail.jsx";
import Button from "../ui/Button.jsx";
import Input from "../ui/Input.jsx";
import { formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

const DAY = 24 * 60 * 60 * 1000;
const today = () => new Date().toISOString().slice(0, 10);

// Same rule as the server: daily plan = half a day's rent per extra day, per-km plan = Rs 500 per extra day
const defaultPenaltyRupees = (booking) => (booking.pricingType === "daily" ? booking.ratePaise / 200 : 500);

// Admin: mark the car as returned. A late return adds rent for each extra day plus a penalty.
export default function ReturnPanel({ booking, onChange }) {
  const [returnDate, setReturnDate] = useState(today());
  const [penalty, setPenalty] = useState(String(defaultPenaltyRupees(booking)));
  const [saving, setSaving] = useState(false);

  const returned = !!booking.returnedOn;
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
      onChange();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (booking.status === "cancelled") return null;

  if (returned) {
    return (
      <Panel title="Car return">
        <p className="text-sm text-stone-700">
          Returned on <strong>{new Date(booking.returnedOn).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</strong>.
        </p>
        {booking.extraDays > 0 ? (
          <p className="mt-2 text-sm text-red-700">
            {booking.extraDays} extra {booking.extraDays === 1 ? "day" : "days"}: rent {formatRupees(booking.extraRentPaise)} + penalty {formatRupees(booking.penaltyPaise)}.
          </p>
        ) : (
          <p className="mt-2 text-sm text-emerald-700">Returned on time. No extra charge.</p>
        )}
      </Panel>
    );
  }

  return (
    <Panel title="Car return" description="Set the day the car came back. Late days are charged.">
      {perKmNotEnded ? (
        <p className="text-sm text-stone-500">End the trip with the meter reading first.</p>
      ) : (
        <div className="space-y-3">
          <Input label="Return date" type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
          <Input label="Penalty per extra day (₹)" type="number" min="0" value={penalty} onChange={(e) => setPenalty(e.target.value)} hint="You can change this price." />
          {extraDays > 0 && (
            <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">
              <p className="font-medium">{extraDays} extra {extraDays === 1 ? "day" : "days"}</p>
              {extraRent > 0 && <p>Extra rent: {formatRupees(extraRent)}</p>}
              <p>Penalty: {formatRupees(penaltyTotal)}</p>
              <p className="mt-1 font-semibold">Added to bill: {formatRupees(extraRent + penaltyTotal)}</p>
            </div>
          )}
          <Button size="lg" className="w-full" onClick={save} loading={saving}>Mark as returned</Button>
        </div>
      )}
    </Panel>
  );
}
