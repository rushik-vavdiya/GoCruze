import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, Flag, Mail, MessageCircle, Phone, Play, RotateCcw, Smartphone } from "lucide-react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import CarPhoto from "../../components/admin/CarPhoto.jsx";
import NumberPlate from "../../components/admin/NumberPlate.jsx";
import { GivePanel, PapersPanel, TakeBackPanel } from "../../components/admin/SelfPanels.jsx";
import ReturnPanel from "../../components/admin/ReturnPanel.jsx";
import { FuelPanel, HelpCalls, MeterPanel, WherePanel } from "../../components/admin/TripProof.jsx";
import AgreePanel from "../../components/admin/AgreePanel.jsx";
import { HandoverPanel, StartPanel } from "../../components/admin/RidePanels.jsx";
import DriverPanel from "../../components/admin/DriverPanel.jsx";
import PaymentPanel from "../../components/admin/PaymentPanel.jsx";
import AgreementPanel from "../../components/admin/AgreementPanel.jsx";
import TripSummary from "../../components/bookings/TripSummary.jsx";
import { BackLink, DetailHeader, Facts, MoneyLine, Panel, showDate, showDateTime } from "../../components/admin/Detail.jsx";
import Button from "../../components/ui/Button.jsx";
import Select from "../../components/ui/Select.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { ErrorState } from "../../components/ui/EmptyState.jsx";
import { bookingState, formatRupees, isStepped, notStarted, paymentSummary } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";
import { useLive } from "../../live/live.js";


const utc = { timeZone: "UTC" };

// What the message to the customer is about. Each one fills in the text.
const inquiryTypes = [
  { value: "pickup", label: "Pickup reminder", subject: "Your pickup details", text: (n, c, d) => `Hi ${n}, this is a reminder for your ${c} pickup on ${d}. Please keep your driving licence and ID with you. Let us know if you need to change anything.` },
  { value: "documents", label: "Documents needed", subject: "Documents needed for your booking", text: (n, c) => `Hi ${n}, to confirm your ${c} booking we need your driving licence and a government ID. Please send them in My trips or reply to this message.` },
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
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [inquiry, setInquiry] = useState("pickup");
  const [draft, setDraft] = useState(null);
  const [recheck, setRecheck] = useState(false); // self drive: the car is checked a second time

  const load = useCallback(() => {
    setError("");
    bookingApi.getBooking(id).then((r) => setBooking(r.booking)).catch((err) => setError(getErrorMessage(err)));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useLive(["bookings"], load);

  async function setStatus(status) {
    if (status === "cancelled" && !window.confirm("Cancel this booking?")) return;
    setBusy(status);
    try {
      const saved = await bookingApi.changeBookingStatus(id, status);
      toast.success({ completed: "Booking completed", cancelled: "Booking cancelled", confirmed: bookingState(saved.booking) === "bring" ? "The booking is back. Choose who brings the car." : bookingState(saved.booking) === "waiting" ? "The booking is back. Choose a driver to confirm it." : "Booking is confirmed again" }[status]);
      if (status === "confirmed" && booking.driverId && !saved.booking.driverId) toast.error(`${booking.driverId.name} is not free any more. Choose a driver again.`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy("");
    }
  }

  if (error) return <div className="space-y-4"><BackLink to="/admin/bookings">All bookings</BackLink><ErrorState title="Could not load this booking" text={error} onRetry={load} /></div>;
  if (!booking) return <div className="space-y-4"><Skeleton className="h-24 w-full rounded-3xl" /><div className="grid gap-6 lg:grid-cols-[1fr_360px]"><Skeleton className="h-96 rounded-3xl" /><Skeleton className="h-72 rounded-3xl" /></div></div>;

  const car = booking.carId;
  const user = booking.userId;
  const perKm = booking.pricingType === "perKm";
  const waiting = bookingState(booking) === "waiting"; // nothing else can be done before a driver is chosen
  const self = isStepped(booking), selfOpen = self && booking.status === "confirmed"; // self drive goes step by step
  const openPerKm = perKm && !self && booking.status === "confirmed" && !waiting;
  const withDriver = booking.drivingOption === "driver";
  const hasFinal = booking.finalPaise !== null && booking.finalPaise !== undefined;
  const total = paymentSummary(booking).total;

  const kind = inquiryTypes.find((t) => t.value === inquiry);
  const firstName = (user?.name || "there").split(" ")[0];
  const message = draft ?? kind.text(firstName, car?.displayName || "car", showDate(booking.startDate, utc), formatRupees(total));
  const phone = user?.phone || "";

  // What to do now, in one sentence, with the button for it
  const meter = (mode) => () => navigate(`/admin/bookings/${id}/meter/${mode}`);
  const auto = withDriver && !!booking.driverId && booking.status === "confirmed"; // the clock of the driver changes the status
  const step = booking.status === "completed" ? { text: "This booking is completed. Check that the payment is done.", ...(booking.finishedByDriver && { label: "Open the trip again", icon: RotateCcw, run: () => setStatus("confirmed"), wait: "confirmed", second: true }) }
    : booking.status === "cancelled" ? { text: "This booking was cancelled. You can bring it back.", label: "Bring back booking", icon: RotateCcw, run: () => setStatus("confirmed"), wait: "confirmed" }
    : waiting ? { text: "This booking needs a driver. Choose one below, that confirms the booking." }
    : notStarted(booking) ? { text: `This trip starts on ${showDate(booking.startDate, utc)}. There is nothing to do before that day.` }
    : !perKm ? { text: "When the car is back and all is fine, mark the booking as completed.", label: "Mark as completed", icon: CheckCircle2, run: () => setStatus("completed"), wait: "completed" }
    : booking.tripStartedAt ? { text: "The trip has started. When the car is back, write what the meter shows and the bill is made for you.", label: "End trip", icon: Flag, run: meter("end") }
    : { text: "When the customer collects the car, write what the meter shows.", label: "Start trip", icon: Play, run: meter("start") };
  const now = bookingState(booking), byHand = !(auto && booking.guided && !perKm); // the steps of a ride with our driver cannot be jumped over
  const cancelButton = <Button size="lg" variant="danger" loading={busy === "cancelled"} onClick={() => setStatus("cancelled")}>Cancel booking</Button>;
  const contact = "flex min-h-12 items-center justify-center gap-2 rounded-[10px] border-2 border-stone-900 bg-white px-2 pt-0.5 text-sm font-bold text-stone-900 transition-colors hover:bg-stone-900 hover:text-white";
  const off = "pointer-events-none opacity-40";

  const timeline = [
    ["Booked", booking.createdAt],
    booking.papersOkAt && ["Papers checked", booking.papersOkAt],
    booking.startOkAt && ["Start photos checked", booking.startOkAt],
    booking.tripStartedAt && [self ? "Customer got the car" : "Trip started", booking.tripStartedAt],
    booking.backAt && ["Customer brings it back", booking.backAt],
    booking.tripEndedAt && !self && ["Trip ended", booking.tripEndedAt],
    booking.agreedAt && !self && ["Both agreed", booking.agreedAt],
    booking.carCheck && [self ? "Car checked at the office" : "Car checked by the driver", booking.carCheck.at],
    booking.keyAt && ["Key and money taken", booking.keyAt],
    booking.status === "cancelled" && ["Cancelled", booking.updatedAt],
    booking.status === "completed" && !booking.tripEndedAt && ["Completed", booking.updatedAt],
  ].filter(Boolean);

  return (
    <div className="space-y-3">
      <BackLink to="/admin/bookings">All bookings</BackLink>

      <DetailHeader title={car?.displayName || "Car removed"} text={`${showDate(booking.startDate, utc)} to ${showDate(booking.endDate, utc)}, ${booking.days} ${booking.days === 1 ? "day" : "days"}`}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <StatusBadge status={bookingState(booking)} />
          <p><span className="block font-display text-[2rem] leading-none tabular-nums">{formatRupees(total)}</span><span className="text-sm">{hasFinal ? "final amount" : perKm ? "estimate, charged per km" : "total"}</span></p>
        </div>
      </DetailHeader>

      <HelpCalls bookingId={booking._id} />

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="contents xl:block xl:space-y-4">
          {auto && !booking.tripStartedAt && <StartPanel booking={booking} onChange={load} className="order-1" />}
          {selfOpen && (!booking.papersOkAt ? <PapersPanel booking={booking} onChange={load} className="order-1">{cancelButton}</PapersPanel>
            : !booking.tripStartedAt ? <>
              <DriverPanel key={`bring-${booking._id}`} booking={booking} onChange={load} className="order-1" />
              <GivePanel booking={booking} onChange={load} className="order-1">{cancelButton}</GivePanel>
            </> : !booking.agreedAt ? <>
              <TakeBackPanel booking={booking} onChange={load} className="order-1" />
              <GivePanel booking={booking} onChange={load} className="order-2">{cancelButton}</GivePanel>
            </> : recheck ? <TakeBackPanel booking={booking} onChange={load} onDone={() => setRecheck(false)} className="order-1" />
              : <HandoverPanel booking={booking} onChange={load} className="order-1"><Button size="lg" variant="secondary" onClick={() => setRecheck(true)}>Check the car again</Button></HandoverPanel>)}
          {selfOpen ? null : now === "returning" ? <HandoverPanel booking={booking} onChange={load} className="order-1">{cancelButton}</HandoverPanel> : now === "checking" ? (
            <AgreePanel booking={booking} onChange={load} className="order-1">{cancelButton}</AgreePanel>
          ) : <Panel title="What to do now" className="order-1">
            <p className="text-base text-stone-900">{!auto ? step.text : booking.tripStartedAt ? `${booking.driverId.name} is on the road. When the driver finishes the trip, you and the customer are asked to agree.${perKm ? " The bill is made by itself." : ""}` : `The trip starts by itself when ${booking.driverId.name} clocks in, after your OK for the start photos.`}</p>
            {auto && byHand && <p className="mt-1 text-sm text-stone-600">You can also do it yourself with these buttons.</p>}
            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              {step.label && byHand && <Button size="lg" variant={auto || step.second ? "secondary" : "primary"} loading={busy === step.wait} onClick={step.run}><step.icon className="size-5" aria-hidden="true" /> {step.label}</Button>}
              {openPerKm && (booking.tripStartedAt
                ? <Button size="lg" variant="secondary" onClick={meter("start")}>Change start meter</Button>
                : <Button size="lg" variant="secondary" onClick={meter("end")}>End trip</Button>)}
              {booking.status === "confirmed" && cancelButton}
            </div>
          </Panel>}

          {withDriver && booking.status === "confirmed" && <DriverPanel key={`driver-${booking._id}`} booking={booking} onChange={load} className="order-1" />}

          {((withDriver && booking.status === "confirmed" && !booking.finishAskedAt) || (selfOpen && !booking.tripStartedAt)) && <WherePanel booking={booking} className="order-2" />}
          <FuelPanel booking={booking} onChange={load} className="order-2" />
          <MeterPanel booking={booking} onChange={load} className="order-2" />

          <Panel title="Trip and customer" className="order-3">
            <div className="mb-3 flex items-center gap-4">
              <CarPhoto src={car?.images?.[0]?.url} className="w-36 sm:w-44" />
              <div>
                <p className="text-base font-bold text-stone-900">{car?.displayName || "Car removed"}</p>
                {car?.registration && <div className="mt-1.5"><NumberPlate value={car.registration} /></div>}
              </div>
            </div>
            <Facts
              items={[
                ["Customer", user?.name || "Account removed"],
                ["Phone", phone && <a href={`tel:${phone}`} className="underline underline-offset-4">{phone}</a>],
                ["Email", user?.email && <a href={`mailto:${user.email}`} className="break-all underline underline-offset-4">{user.email}</a>],
                ["Who drives", withDriver ? ["Our driver", booking.driverId?.name].filter(Boolean).join(", ") : "The customer (self drive)"],
                ["Who brings the car", self && (booking.deliverId?.name || "Not chosen yet")],
                ["Pickup", [showDate(booking.startDate, utc), booking.pickupTime].filter(Boolean).join(", ")],
                [self ? "We bring it to" : "Pickup place", booking.drivingOption === "driver" || self ? booking.pickupAddress : car?.locationId?.name || "At our office"],
                ["Live location", booking.shareLocation && booking.status === "confirmed" && !(self && booking.tripStartedAt) && "The customer shares it on the trip day"],
                ["Return", showDate(booking.endDate, utc)],
                ["Customer note", booking.note],
                ["Booking number", `#${booking._id.slice(-6).toUpperCase()}`],
              ]}
            />
          </Panel>

          {self && (booking.papersOkAt || !selfOpen) && <PapersPanel booking={booking} onChange={load} className="order-4" />}
          {!self && !withDriver && booking.status === "confirmed" && <Panel title="Licence and ID" className="order-4"><p className="text-sm text-stone-900">This booking is from before, so no papers came with it. Look at the driving licence and the ID when the customer takes the car.</p></Panel>}

          <Panel title="How the price is worked out" className="order-5">
            <dl>
              <MoneyLine label={perKm ? "Price for one km" : "Price for one day"}>{formatRupees(booking.ratePaise)}</MoneyLine>
              {!perKm && <MoneyLine label={`${booking.days} ${booking.days === 1 ? "day" : "days"} × ${formatRupees(booking.ratePaise)}`}>{formatRupees(booking.days * booking.ratePaise)}</MoneyLine>}
              {perKm && <MoneyLine label="Lowest charge">{formatRupees(booking.minimumBlockPaise || booking.estimatedPaise)}</MoneyLine>}
              {booking.allowancePaise > 0 && <MoneyLine label="Driver allowance">{formatRupees(booking.allowancePaise * booking.days)}</MoneyLine>}
              {booking.extraRentPaise > 0 && <MoneyLine label="Rent for late days">{formatRupees(booking.extraRentPaise)}</MoneyLine>}
              {booking.penaltyPaise > 0 && <MoneyLine label="Late charge">{formatRupees(booking.penaltyPaise)}</MoneyLine>}
              <MoneyLine strong label={hasFinal || !perKm ? "Total" : "Estimate"}>{formatRupees(total)}</MoneyLine>
            </dl>
            {perKm && (booking.tripStartedAt || hasFinal) && <TripSummary booking={booking} />}
          </Panel>
        </div>

        <aside className="contents xl:block xl:space-y-4">
          <div className="order-2"><PaymentPanel key={`pay-${booking._id}`} booking={booking} onChange={load} /></div>
          <AgreementPanel key={`agr-${booking._id}`} booking={booking} className="order-2" />
          <div className="order-6 empty:hidden"><ReturnPanel key={booking._id} booking={booking} onChange={load} /></div>

          <Panel title="Write to the customer" className="order-7">
            <div className="space-y-4">
              <Select label="What is it about?" value={inquiry} onChange={(e) => { setInquiry(e.target.value); setDraft(null); }} options={inquiryTypes} />
              <Textarea label="Message" rows={5} value={message} onChange={(e) => setDraft(e.target.value)} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <a href={phone ? `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(message)}` : undefined} target="_blank" rel="noreferrer" aria-disabled={!phone} className={`${contact} ${phone ? "" : off}`}><MessageCircle className="size-5" aria-hidden="true" /> WhatsApp</a>
              <a href={phone ? `sms:${phone}?body=${encodeURIComponent(message)}` : undefined} aria-disabled={!phone} className={`${contact} ${phone ? "" : off}`}><Smartphone className="size-5" aria-hidden="true" /> SMS</a>
              <a href={user?.email ? `mailto:${user.email}?subject=${encodeURIComponent(`${kind.subject} (#${booking._id.slice(-6).toUpperCase()})`)}&body=${encodeURIComponent(message)}` : undefined} aria-disabled={!user?.email} className={`${contact} ${user?.email ? "" : off}`}><Mail className="size-5" aria-hidden="true" /> Email</a>
              <a href={phone ? `tel:${phone}` : undefined} aria-disabled={!phone} className={`${contact} ${phone ? "" : off}`}><Phone className="size-5" aria-hidden="true" /> Call</a>
            </div>
            {!phone && <p className="mt-3 text-xs text-stone-600">This customer has not given a phone number.</p>}
          </Panel>

          <Panel title="What has happened" className="order-8">
            <Facts items={timeline.map(([label, at]) => [label, showDateTime(at)])} />
          </Panel>
        </aside>
      </div>
    </div>
  );
}
