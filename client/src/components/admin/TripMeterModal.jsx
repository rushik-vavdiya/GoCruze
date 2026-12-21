import { useEffect, useState } from "react";
import { ImagePlus } from "lucide-react";
import toast from "react-hot-toast";
import Modal from "../ui/Modal.jsx";
import Input from "../ui/Input.jsx";
import Textarea from "../ui/Textarea.jsx";
import Button from "../ui/Button.jsx";
import * as bookingApi from "../../api/booking.api.js";
import { formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";
import { perKmPrice } from "../bookings/TripSummary.jsx";
import TripSummary from "../bookings/TripSummary.jsx";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];

// Admin form to start or end a per-km trip with the odometer reading and a meter photo.
// `mode` is "start" or "end". `onSaved(booking)` receives the updated booking.
export default function TripMeterModal({ booking, mode, onClose, onSaved }) {
  const isEnd = mode === "end";
  const [startReading, setStartReading] = useState("");
  const [endReading, setEndReading] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setStartReading(booking?.startOdometer ?? "");
    setEndReading("");
    setNote("");
    setFile(null);
    setError("");
  }, [booking, mode]);

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!booking) return null;

  const needsStart = isEnd && (booking.startOdometer === null || booking.startOdometer === undefined);
  const startValue = needsStart ? Number(startReading) : booking.startOdometer;
  const km = isEnd && endReading !== "" && startValue !== "" && startValue !== null && Number(endReading) >= Number(startValue)
    ? Math.round((Number(endReading) - Number(startValue)) * 10) / 10
    : null;
  const price = km === null ? null : perKmPrice(booking, km);

  function pickFile(event) {
    const picked = event.target.files?.[0];
    if (!picked) return;
    if (!imageTypes.includes(picked.type)) return setError("Photo must be JPG, PNG or WEBP");
    if (picked.size > 5 * 1024 * 1024) return setError("Photo must be under 5 MB");
    setError("");
    setFile(picked);
  }

  async function submit(event) {
    event.preventDefault();
    if (!isEnd && startReading === "") return setError("Enter the odometer reading");
    if (needsStart && startReading === "") return setError("Enter the odometer reading at the start of the trip");
    if (isEnd && endReading === "") return setError("Enter the odometer reading at the end of the trip");
    if (isEnd && Number(endReading) < Number(startValue)) return setError("End reading cannot be lower than the start reading");
    if (!file) return setError("Upload a photo of the meter");

    const body = new FormData();
    if (!isEnd || needsStart) body.append("startOdometer", startReading);
    if (isEnd) body.append("endOdometer", endReading);
    if (note.trim()) body.append("note", note.trim());
    body.append("image", file);

    setSaving(true);
    try {
      const result = isEnd ? await bookingApi.endTrip(booking._id, body) : await bookingApi.startTrip(booking._id, body);
      toast.success(isEnd ? `Trip completed. Amount to pay: ${formatRupees(result.booking.finalPaise)}` : "Trip started");
      onSaved(result.booking);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={Boolean(booking)} onClose={() => !saving && onClose()} labelledBy="trip-meter-title" width="max-w-[560px]">
      <h2 id="trip-meter-title" className="pr-8 font-display text-3xl text-stone-900">{isEnd ? "End trip" : "Start trip"}</h2>
      <p className="mt-1 text-sm text-stone-500">
        {booking.carId?.displayName || "Car"} · {booking.userId?.name || "Customer"} · {formatRupees(booking.ratePaise)} per km
      </p>

      {booking.carId?.images?.[0]?.url && (
        <img src={booking.carId.images[0].url} alt={booking.carId.displayName} className="mt-4 aspect-[16/7] w-full rounded-xl object-cover" />
      )}

      {isEnd && booking.startMeterImage?.url && (
        <div className="mt-4">
          <TripSummary booking={booking} />
        </div>
      )}

      <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
        {(!isEnd || needsStart) && (
          <Input
            label="Odometer at start (km)"
            type="number"
            min="0"
            step="0.1"
            inputMode="decimal"
            value={startReading}
            onChange={(e) => { setStartReading(e.target.value); setError(""); }}
            placeholder="e.g. 45210"
          />
        )}

        {isEnd && (
          <Input
            label="Odometer at end (km)"
            type="number"
            min="0"
            step="0.1"
            inputMode="decimal"
            value={endReading}
            onChange={(e) => { setEndReading(e.target.value); setError(""); }}
            placeholder="e.g. 45480"
            hint={!needsStart ? `Start reading: ${booking.startOdometer} km` : undefined}
          />
        )}

        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-stone-700">
            Photo of the meter {isEnd ? "at the end" : "at the start"} <span className="text-red-600">*</span>
          </span>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-center transition hover:border-stone-400 hover:bg-stone-100">
            {preview ? (
              <img src={preview} alt="Meter photo preview" className="max-h-56 rounded-lg object-contain" />
            ) : (
              <ImagePlus className="size-7 text-stone-400" aria-hidden="true" />
            )}
            <span className="text-sm font-medium text-stone-800">{file ? file.name : "Click to upload the meter photo"}</span>
            <span className="text-xs text-stone-500">JPG, PNG or WEBP · up to 5 MB</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickFile} className="sr-only" />
          </label>
        </div>

        <Textarea label="Note (optional)" rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Fuel level, damage or other details" />

        {price && (
          <dl className="space-y-1.5 rounded-xl bg-amber-50 p-4 text-sm">
            <div className="flex justify-between text-stone-700"><dt>Kilometres driven</dt><dd className="font-medium">{km} km</dd></div>
            <div className="flex justify-between text-stone-700"><dt>{km} km × {formatRupees(booking.ratePaise)}</dt><dd>{formatRupees(price.kmCharge)}</dd></div>
            {price.kmCharge < price.minimum && (
              <div className="flex justify-between text-stone-700"><dt>Minimum charge applied</dt><dd>{formatRupees(price.minimum)}</dd></div>
            )}
            {price.allowance > 0 && (
              <div className="flex justify-between text-stone-700"><dt>Driver allowance × {booking.days}</dt><dd>{formatRupees(price.allowance)}</dd></div>
            )}
            <div className="flex justify-between border-t border-amber-200 pt-2 text-base font-semibold text-stone-900">
              <dt>Amount to pay</dt>
              <dd>{formatRupees(price.total)}</dd>
            </div>
          </dl>
        )}

        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" loading={saving}>{isEnd ? "End trip and calculate" : "Start trip"}</Button>
        </div>
      </form>
    </Modal>
  );
}
