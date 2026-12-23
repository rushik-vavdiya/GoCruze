import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ImagePlus } from "lucide-react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import Section from "../../components/admin/Section.jsx";
import Input from "../../components/ui/Input.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import Button from "../../components/ui/Button.jsx";
import { PageLoader } from "../../components/Spinner.jsx";
import TripSummary, { perKmPrice } from "../../components/bookings/TripSummary.jsx";
import { formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];

// Admin page to start or end a per-km trip: odometer reading and a meter photo.
// /admin/bookings/:id/meter/start  and  /admin/bookings/:id/meter/end
export default function TripMeterForm() {
  const { id, mode } = useParams();
  const isEnd = mode === "end";
  const navigate = useNavigate();
  const back = `/admin/bookings/${id}`;
  const [booking, setBooking] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [startReading, setStartReading] = useState("");
  const [endReading, setEndReading] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    bookingApi.getBooking(id)
      .then((r) => { setBooking(r.booking); setStartReading(r.booking.startOdometer ?? ""); })
      .catch((err) => setLoadError(getErrorMessage(err)));
  }, [id]);

  useEffect(() => {
    if (!file) return setPreview("");
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (loadError) return <p role="alert" className="rounded-2xl bg-red-50 p-5 text-sm text-red-800">{loadError} <Link to="/admin/bookings" className="font-semibold underline">Back to bookings</Link></p>;
  if (!booking) return <PageLoader />;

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
      const result = isEnd ? await bookingApi.endTrip(id, body) : await bookingApi.startTrip(id, body);
      toast.success(isEnd ? `Trip completed. Amount to pay: ${formatRupees(result.booking.finalPaise)}` : "Trip started");
      navigate(back);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const actions = (
    <div className="flex gap-2">
      <Button variant="secondary" onClick={() => navigate(back)} disabled={saving}>Cancel</Button>
      <Button type="submit" loading={saving}>{isEnd ? "End trip and calculate" : "Start trip"}</Button>
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-3xl">
      <Link to={back} className="inline-flex min-h-11 items-center gap-1.5 text-[13px] text-stone-500 hover:text-stone-900"><ArrowLeft className="size-3.5" aria-hidden="true" /> Back to booking</Link>
      <div className="mt-3 flex flex-col gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl leading-tight tracking-tight text-stone-900 sm:text-5xl">{isEnd ? "End trip" : "Start trip"}</h1>
          <p className="mt-1 text-sm text-stone-500">{booking.carId?.displayName || "Car"} · {booking.userId?.name || "Customer"} · {formatRupees(booking.ratePaise)} per km</p>
        </div>
        {actions}
      </div>

      <div className="mt-6 space-y-6">
        {isEnd && booking.startMeterImage?.url && <Section title="Trip so far"><TripSummary booking={booking} /></Section>}

        <Section title="Odometer reading">
          <div className="space-y-4">
            {(!isEnd || needsStart) && (
              <Input label="Odometer at start (km) *" type="number" min="0" step="0.1" inputMode="decimal" value={startReading} onChange={(e) => { setStartReading(e.target.value); setError(""); }} placeholder="e.g. 45210" />
            )}
            {isEnd && (
              <Input label="Odometer at end (km) *" type="number" min="0" step="0.1" inputMode="decimal" value={endReading} onChange={(e) => { setEndReading(e.target.value); setError(""); }} placeholder="e.g. 45480" hint={!needsStart ? `Start reading: ${booking.startOdometer} km` : undefined} />
            )}
            {price && (
              <dl className="space-y-1.5 rounded-xl bg-amber-50 p-4 text-sm">
                <div className="flex justify-between text-stone-700"><dt>Kilometres driven</dt><dd className="font-medium">{km} km</dd></div>
                <div className="flex justify-between text-stone-700"><dt>{km} km × {formatRupees(booking.ratePaise)}</dt><dd>{formatRupees(price.kmCharge)}</dd></div>
                {price.kmCharge < price.minimum && <div className="flex justify-between text-stone-700"><dt>Minimum charge applied</dt><dd>{formatRupees(price.minimum)}</dd></div>}
                {price.allowance > 0 && <div className="flex justify-between text-stone-700"><dt>Driver allowance × {booking.days}</dt><dd>{formatRupees(price.allowance)}</dd></div>}
                <div className="flex justify-between border-t border-amber-200 pt-2 text-base font-semibold text-stone-900"><dt>Amount to pay</dt><dd>{formatRupees(price.total)}</dd></div>
              </dl>
            )}
          </div>
        </Section>

        <Section title={`Photo of the meter ${isEnd ? "at the end" : "at the start"} *`}>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-center transition hover:border-stone-400 hover:bg-stone-100">
            {preview ? <img src={preview} alt="Meter photo preview" className="max-h-56 rounded-lg object-contain" /> : <ImagePlus className="size-7 text-stone-400" aria-hidden="true" />}
            <span className="text-sm font-medium text-stone-800">{file ? file.name : "Click to upload the meter photo"}</span>
            <span className="text-xs text-stone-500">JPG, PNG or WEBP · up to 5 MB</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickFile} className="sr-only" />
          </label>
        </Section>

        <Section title="Note">
          <Textarea label="Note (optional)" rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Fuel level, damage or other details" />
        </Section>

        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </div>

      <div className="mt-6 flex justify-end border-t border-stone-200 pt-6">{actions}</div>
    </form>
  );
}
