import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import { MoneyLine } from "../../components/admin/Detail.jsx";
import FormPage, { FormLoadError } from "../../components/admin/FormPage.jsx";
import Section from "../../components/admin/Section.jsx";
import UploadBox from "../../components/ui/UploadBox.jsx";
import Input from "../../components/ui/Input.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import { PageLoader } from "../../components/Spinner.jsx";
import TripSummary, { perKmPrice } from "../../components/bookings/TripSummary.jsx";
import { formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];

// Admin page to start or end a per-km trip: meter reading and a meter photo.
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

  if (loadError) return <FormLoadError back="/admin/bookings" backLabel="All bookings" text={loadError} />;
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
    if (!isEnd && startReading === "") return setError("Write what the meter shows");
    if (needsStart && startReading === "") return setError("Write what the meter showed at the start");
    if (isEnd && endReading === "") return setError("Write what the meter shows now");
    if (isEnd && Number(endReading) < Number(startValue)) return setError("The meter at the end cannot be lower than at the start");
    if (!file) return setError("Add a photo of the meter");

    const body = new FormData();
    if (!isEnd || needsStart) body.append("startOdometer", startReading);
    if (isEnd) body.append("endOdometer", endReading);
    if (note.trim()) body.append("note", note.trim());
    body.append("image", file);

    setSaving(true);
    try {
      const result = isEnd ? await bookingApi.endTrip(id, body) : await bookingApi.startTrip(id, body);
      toast.success(isEnd ? `${result.booking.status === "completed" ? "Trip completed" : "Saved. Now the customer has to agree"}. Amount to pay: ${formatRupees(result.booking.finalPaise)}` : "Trip started");
      navigate(back);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormPage back={back} backLabel="Back to the booking" title={isEnd ? "End the trip" : "Start the trip"}
      text={`${booking.carId?.displayName || "Car"} for ${booking.userId?.name || "a customer"}, ${formatRupees(booking.ratePaise)} for each km.`}
      onSubmit={submit} saving={saving} saveLabel={isEnd ? "End trip and make the bill" : "Start trip"}>
      <Section title="What does the car meter show?" description="The total km on the meter behind the steering wheel.">
        <div className="space-y-5">
          {(!isEnd || needsStart) && (
            <Input label="Meter at the start (km) *" type="number" min="0" step="0.1" inputMode="decimal" value={startReading} onChange={(e) => { setStartReading(e.target.value); setError(""); }} placeholder="45210" />
          )}
          {isEnd && (
            <Input label="Meter at the end (km) *" type="number" min="0" step="0.1" inputMode="decimal" value={endReading} onChange={(e) => { setEndReading(e.target.value); setError(""); }} placeholder="45480" hint={!needsStart ? `At the start it was ${booking.startOdometer} km.` : undefined} />
          )}
          {price && (
            <dl className="rounded-2xl bg-amber-100 px-5 py-3">
              <MoneyLine label="Distance driven">{km} km</MoneyLine>
              <MoneyLine label={`${km} km × ${formatRupees(booking.ratePaise)}`}>{formatRupees(price.kmCharge)}</MoneyLine>
              {price.kmCharge < price.minimum && <MoneyLine label="Lowest charge is used instead">{formatRupees(price.minimum)}</MoneyLine>}
              {price.allowance > 0 && <MoneyLine label={`Driver allowance × ${booking.days}`}>{formatRupees(price.allowance)}</MoneyLine>}
              <MoneyLine strong label="Customer pays">{formatRupees(price.total)}</MoneyLine>
            </dl>
          )}
        </div>
      </Section>

      <Section title="Photo of the meter" description="A clear photo is needed, so the bill can be checked later.">
        {preview && <img src={preview} alt="The meter photo you chose" className="mb-3 max-h-64 rounded-xl object-contain" />}
        <UploadBox label={file ? "Change the photo" : "Take or choose a photo"} onChange={pickFile} />
      </Section>

      <Section title="Note">
        <Textarea label="Anything to remember" rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Fuel level, damage or other details" />
      </Section>

      {isEnd && booking.startMeterImage?.url && <Section title="The trip so far"><TripSummary booking={booking} /></Section>}
      {error && <p role="alert" className="rounded-2xl bg-red-100 px-5 py-4 text-sm font-bold text-red-800">{error}</p>}
    </FormPage>
  );
}
