import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Flag, Mail, MapPin, MessageCircle, Phone, Play, Smartphone } from "lucide-react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import NumberPlate from "../../components/admin/NumberPlate.jsx";
import CustomerDocuments from "../../components/admin/CustomerDocuments.jsx";
import ReturnPanel from "../../components/admin/ReturnPanel.jsx";
import PaymentPanel from "../../components/admin/PaymentPanel.jsx";
import TripMeterModal from "../../components/admin/TripMeterModal.jsx";
import TripSummary from "../../components/bookings/TripSummary.jsx";
import { BackLink, Facts, Initials, Panel, showDate, showDateTime } from "../../components/admin/Detail.jsx";
import Button from "../../components/ui/Button.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { ErrorState } from "../../components/ui/EmptyState.jsx";
import { formatRupees, paymentSummary } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";
import { imageUrl } from "../../utils/image.js";


const utc = { timeZone: "UTC" };

// Kinds of inquiry the admin can make to the customer. Each one prefills the message.
const inquiryTypes = [
  { value: "pickup", label: "Pickup reminder", subject: "Your pickup details", text: (n, c, d) => `Hi ${n}, this is a reminder for your ${c} pickup on ${d}. Please bring your driving licence and ID. Let us know if you need to change anything.` },
  { value: "documents", label: "Documents needed", subject: "Documents needed for your booking", text: (n, c) => `Hi ${n}, to confirm your ${c} booking we need your driving licence and a government ID. Please upload them in your account or reply to this message.` },
  { value: "payment", label: "Price or payment", subject: "About your booking amount", text: (n, c, d, a) => `Hi ${n}, about your ${c} booking: the amount is ${a}. Please let us know if you have any questions about the price or payment.` },
  { value: "trip", label: "Trip update", subject: "An update on your trip", text: (n, c) => `Hi ${n}, we have an update about your ${c} trip. Please call us back when you can.` },
  { value: "feedback", label: "Feedback after trip", subject: "How was your trip?", text: (n, c) => `Hi ${n}, thank you for choosing us for your ${c} trip. We would love to hear how it went.` },
  { value: "custom", label: "Something else", subject: "About your booking", text: (n) => `Hi ${n}, ` },
];

// Phone number for wa.me: digits only, adds India's +91 to 10-digit numbers
const waNumber = (phone = "") => {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
};

// Full page for one booking: trip, customer, price, trip meter and status actions.
export default function BookingDetail() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState("");
  const [trip, setTrip] = useState(null);
  const [busy, setBusy] = useState("");
  const [inquiry, setInquiry] = useState("pickup");
  const [draft, setDraft] = useState(null);

  const load = useCallback(() => {
    setError("");
    bookingApi.getBooking(id).then((r) => setBooking(r.booking)).catch((err) => setError(getErrorMessage(err)));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(status) {
    if (status === "cancelled" && !window.confirm("Cancel this booking?")) return;
    setBusy(status);
    try {
      await bookingApi.changeBookingStatus(id, status);
      toast.success(`Booking marked as ${status}`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy("");
    }
  }

  if (error) return <div className="space-y-4"><BackLink to="/admin/bookings">All bookings</BackLink><ErrorState title="Could not load this booking" text={error} onRetry={load} /></div>;
  if (!booking) return <div className="space-y-6"><Skeleton className="h-24 w-full rounded-3xl" /><div className="grid gap-6 lg:grid-cols-[1fr_360px]"><Skeleton className="h-96 rounded-3xl" /><Skeleton className="h-72 rounded-3xl" /></div></div>;

  const car = booking.carId;
  const user = booking.userId;
  const perKm = booking.pricingType === "perKm";
  const openPerKm = perKm && booking.status === "confirmed";
  const hasFinal = booking.finalPaise !== null && booking.finalPaise !== undefined;
  const total = paymentSummary(booking).total;

  const kind = inquiryTypes.find((t) => t.value === inquiry);
  const firstName = (user?.name || "there").split(" ")[0];
  const message = draft ?? kind.text(firstName, car?.displayName || "car", showDate(booking.startDate, utc), formatRupees(total));
  const phone = user?.phone || "";

  const timeline = [
    ["Booked", booking.createdAt],
    booking.tripStartedAt && ["Trip started", booking.tripStartedAt],
    booking.tripEndedAt && ["Trip ended", booking.tripEndedAt],
    booking.status === "cancelled" && ["Cancelled", booking.updatedAt],
    booking.status === "completed" && !booking.tripEndedAt && ["Completed", booking.updatedAt],
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <BackLink to="/admin/bookings">All bookings</BackLink>

      <header className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-stone-950 p-6 text-white sm:p-8">
        <div>
          <p className="text-xs font-medium tracking-[0.16em] text-amber-400 uppercase">Booking #{booking._id.slice(-6).toUpperCase()}</p>
          <h1 className="mt-1 font-display text-4xl leading-tight sm:text-5xl">{car?.displayName || "Car removed"}</h1>
          <p className="mt-1 text-sm text-stone-400">
            {showDate(booking.startDate, utc)} → {showDate(booking.endDate, utc)} · {booking.days} {booking.days === 1 ? "day" : "days"}
          </p>
        </div>
        <div className="text-right">
          <StatusBadge status={booking.status} />
          <p className="mt-3 font-display text-4xl text-amber-400">{formatRupees(total)}</p>
          <p className="text-xs text-stone-400">{hasFinal ? "final amount" : perKm ? "estimate (minimum)" : "total"}</p>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Panel title="Trip">
            <div className="flex flex-col gap-5 sm:flex-row">
              <div className="h-32 w-full shrink-0 overflow-hidden rounded-2xl bg-stone-100 sm:w-48">
                {car?.images?.[0] && <img loading="lazy" decoding="async" src={imageUrl(car.images[0].url, 200)} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0">
                <p className="text-lg font-semibold text-stone-900">{car?.displayName || "Car removed"}</p>
                {car?.registration && <div className="mt-1.5"><NumberPlate value={car.registration} /></div>}
                {car?.locationId?.name && <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-stone-600"><MapPin className="size-4" aria-hidden="true" />Pickup: {car.locationId.name}</p>}
              </div>
            </div>
            <div className="mt-6 border-t border-stone-100 pt-6">
              <Facts
                columns="sm:grid-cols-3"
                items={[
                  ["Pickup date", showDate(booking.startDate, utc)],
                  ["Return date", showDate(booking.endDate, utc)],
                  ["Pickup time", booking.pickupTime],
                  ["Pickup address", booking.drivingOption === "driver" ? booking.pickupAddress : "At our office"],
                  ["Duration", `${booking.days} ${booking.days === 1 ? "day" : "days"}`],
                  ["Driving option", booking.drivingOption === "driver" ? "With driver" : "Self drive"],
                  ["Booked on", showDate(booking.createdAt)],
                  ["Customer note", booking.note],
                ]}
              />
            </div>
          </Panel>

          <Panel title="Customer">
            <div className="flex items-center gap-4">
              <Initials name={user?.name} className="size-12" />
              <div>
                <p className="font-semibold text-stone-900">{user?.name || "User removed"}</p>
                <p className="text-sm text-stone-500">Customer</p>
              </div>
            </div>
            <div className="mt-5">
              <Facts items={[["Email", user?.email && <a href={`mailto:${user.email}`} className="inline-flex min-h-11 items-center break-all hover:underline">{user.email}</a>], ["Phone", user?.phone && <a href={`tel:${user.phone}`} className="inline-flex min-h-11 items-center hover:underline">{user.phone}</a>]]} />
            </div>
          </Panel>

          <CustomerDocuments userId={user?._id} selfDrive={booking.drivingOption === "self"} />

          <Panel title="Pricing">
            <dl className="divide-y divide-stone-100 text-sm">
              <div className="flex justify-between py-3"><dt className="text-stone-500">Plan</dt><dd className="font-medium text-stone-900">{perKm ? "Per km" : "Daily rate"}</dd></div>
              <div className="flex justify-between py-3"><dt className="text-stone-500">Rate</dt><dd className="font-medium text-stone-900">{formatRupees(booking.ratePaise)} {perKm ? "per km" : "per day"}</dd></div>
              {!perKm && <div className="flex justify-between py-3"><dt className="text-stone-500">{booking.days} {booking.days === 1 ? "day" : "days"} × {formatRupees(booking.ratePaise)}</dt><dd className="font-medium text-stone-900">{formatRupees(booking.estimatedPaise)}</dd></div>}
              {perKm && <div className="flex justify-between py-3"><dt className="text-stone-500">Minimum charge</dt><dd className="font-medium text-stone-900">{formatRupees(booking.minimumBlockPaise || booking.estimatedPaise)}</dd></div>}
              {perKm && booking.allowancePaise > 0 && <div className="flex justify-between py-3"><dt className="text-stone-500">Driver allowance</dt><dd className="font-medium text-stone-900">{formatRupees(booking.allowancePaise * booking.days)}</dd></div>}
              <div className="flex justify-between py-3 text-base"><dt className="font-semibold text-stone-900">{hasFinal ? "Final amount" : "Estimated total"}</dt><dd className="font-semibold text-stone-900">{formatRupees(total)}</dd></div>
            </dl>
          </Panel>

          {perKm && (
            <Panel title="Trip meter">
              {booking.tripStartedAt || hasFinal ? <TripSummary booking={booking} /> : <p className="text-sm text-stone-500">The trip has not been started yet. Record the start meter when the customer picks up the car.</p>}
            </Panel>
          )}
        </div>

        <aside className="space-y-6 lg:sticky lg:top-8">
          <Panel title="Actions">
            <div className="space-y-2">
              {openPerKm && (
                <>
                  <Button variant="secondary" size="lg" className="w-full" onClick={() => setTrip("start")}><Play className="size-4" aria-hidden="true" />{booking.tripStartedAt ? "Update start meter" : "Start trip"}</Button>
                  <Button variant="accent" size="lg" className="w-full" onClick={() => setTrip("end")}><Flag className="size-4" aria-hidden="true" />End trip</Button>
                </>
              )}
              {booking.status === "confirmed" && !perKm && <Button variant="accent" size="lg" className="w-full" loading={busy === "completed"} onClick={() => setStatus("completed")}>Mark as completed</Button>}
              {booking.status === "confirmed" && <Button variant="secondary" size="lg" className="w-full" loading={busy === "cancelled"} onClick={() => setStatus("cancelled")}>Cancel booking</Button>}
              {booking.status === "cancelled" && <Button variant="primary" size="lg" className="w-full" loading={busy === "confirmed"} onClick={() => setStatus("confirmed")}>Restore booking</Button>}
              {booking.status === "completed" && <p className="text-sm text-stone-500">This booking is completed.</p>}
            </div>
          </Panel>

          <ReturnPanel booking={booking} onChange={load} />

          <PaymentPanel booking={booking} onChange={load} />

          <Panel title="Contact customer" description={user?.name ? `Reach ${user.name} about this booking.` : undefined}>
            {phone ? (
              <a href={`tel:${phone}`} className="flex items-center justify-center gap-2 rounded-full bg-stone-900 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-stone-700">
                <Phone className="size-4" aria-hidden="true" /> Call {phone}
              </a>
            ) : (
              <p className="rounded-2xl bg-stone-50 p-4 text-sm text-stone-500">This customer has no phone number on file.</p>
            )}

            <div className="mt-5">
              <label htmlFor="inquiry-type" className="text-xs font-medium tracking-wider text-stone-500 uppercase">Inquiry type</label>
              <div id="inquiry-type" role="group" aria-label="Inquiry type" className="mt-2 flex flex-wrap gap-2">
                {inquiryTypes.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    aria-pressed={inquiry === t.value}
                    onClick={() => { setInquiry(t.value); setDraft(null); }}
                    className={`min-h-11 rounded-full border px-3.5 text-[13px] font-medium transition ${inquiry === t.value ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 text-stone-700 hover:border-stone-500"}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <textarea
                value={message}
                onChange={(e) => setDraft(e.target.value)}
                rows={5}
                aria-label="Message to the customer"
                className="mt-3 block w-full rounded-2xl border border-stone-300 bg-white px-3.5 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10"
              />
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <a
                href={phone ? `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(message)}` : undefined}
                target="_blank" rel="noreferrer" aria-disabled={!phone}
                className={`flex flex-col items-center gap-1 rounded-2xl bg-emerald-50 py-3 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100 ${phone ? "" : "pointer-events-none opacity-40"}`}
              >
                <MessageCircle className="size-5" aria-hidden="true" /> WhatsApp
              </a>
              <a
                href={phone ? `sms:${phone}?body=${encodeURIComponent(message)}` : undefined}
                aria-disabled={!phone}
                className={`flex flex-col items-center gap-1 rounded-2xl bg-sky-50 py-3 text-xs font-medium text-sky-800 transition hover:bg-sky-100 ${phone ? "" : "pointer-events-none opacity-40"}`}
              >
                <Smartphone className="size-5" aria-hidden="true" /> SMS
              </a>
              <a
                href={user?.email ? `mailto:${user.email}?subject=${encodeURIComponent(`${kind.subject} (#${booking._id.slice(-6).toUpperCase()})`)}&body=${encodeURIComponent(message)}` : undefined}
                aria-disabled={!user?.email}
                className={`flex flex-col items-center gap-1 rounded-2xl bg-amber-50 py-3 text-xs font-medium text-amber-900 transition hover:bg-amber-100 ${user?.email ? "" : "pointer-events-none opacity-40"}`}
              >
                <Mail className="size-5" aria-hidden="true" /> Email
              </a>
            </div>
          </Panel>

          <Panel title="Timeline">
            <ol className="space-y-5">
              {timeline.map(([label, at], i) => (
                <li key={label} className="relative flex gap-4">
                  {i < timeline.length - 1 && <span className="absolute top-6 bottom-[-1.25rem] left-[7px] w-px bg-stone-200" aria-hidden="true" />}
                  <span className="relative mt-1 size-4 shrink-0 rounded-full border-4 border-amber-400 bg-white" />
                  <div>
                    <p className="text-sm font-medium text-stone-900">{label}</p>
                    <p className="text-xs text-stone-500">{showDateTime(at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </aside>
      </div>

      <TripMeterModal booking={trip ? booking : null} mode={trip} onClose={() => setTrip(null)} onSaved={(b) => { setTrip(null); setBooking((cur) => ({ ...cur, ...b, carId: cur.carId, userId: cur.userId })); load(); }} />
    </div>
  );
}

