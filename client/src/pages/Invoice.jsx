import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Printer } from "lucide-react";
import * as bookingApi from "../api/booking.api.js";
import { useAuth } from "../context/AuthContext.js";
import { PageLoader } from "../components/Spinner.jsx";
import Button from "../components/ui/Button.jsx";
import { APP_NAME, CONTACT } from "../config/app.js";
import { ROLES } from "../config/roles.js";
import { formatRupees, paymentSummary } from "../utils/format.js";
import { getErrorMessage } from "../utils/errors.js";

const show = (value) =>
  new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// A simple receipt for one booking. The Print button opens the browser print window (also "Save as PDF").
export default function Invoice() {
  const { id } = useParams();
  const { user } = useAuth();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // Admin can open any booking. A customer can open only their own.
    if (user.role === ROLES.ADMIN) {
      bookingApi.getBooking(id).then((result) => setBooking(result.booking)).catch((err) => setError(getErrorMessage(err)));
      return;
    }
    bookingApi
      .getMyBookings()
      .then((result) => {
        const found = result.items.find((item) => item._id === id);
        if (found) setBooking(found);
        else setError("Booking not found");
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [id, user.role]);

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <p className="text-stone-700">{error}</p>
        <Link to="/bookings" className="mt-4 inline-block text-sm font-medium underline">Back to my bookings</Link>
      </div>
    );
  }
  if (!booking) return <PageLoader />;

  const { base, total, paid, balance, status } = paymentSummary(booking);
  const customer = booking.userId && booking.userId.name ? booking.userId : user;
  const perKm = booking.pricingType === "perKm";
  const hasFinal = booking.finalPaise !== null && booking.finalPaise !== undefined;
  const receiptNo = String(booking._id).slice(-8).toUpperCase();
  const backTo = user.role === ROLES.ADMIN ? `/admin/bookings/${booking._id}` : "/bookings";

  return (
    <div className="bg-stone-200 px-4 py-10 print:bg-white print:p-0">
      <div className="mx-auto mb-6 flex max-w-sm items-center justify-between print:hidden">
        <Link to={backTo} className="inline-flex min-h-11 items-center text-sm text-stone-700 hover:underline">← Back</Link>
        <Button onClick={() => window.print()}>
          <Printer className="size-4" aria-hidden="true" /> Print receipt
        </Button>
      </div>

      {/* The paper */}
      <div className="mx-auto max-w-sm bg-white px-6 py-8 font-mono text-[13px] leading-relaxed text-stone-900 shadow-lg print:max-w-none print:shadow-none">
        <div className="text-center">
          <p className="text-xl font-bold tracking-widest uppercase">{APP_NAME}</p>
          <p className="text-xs">Car Rental</p>
          <p className="text-xs">{CONTACT.address}</p>
          <p className="text-xs">Tel: {CONTACT.phone}</p>
        </div>

        <Line />
        <h1 className="text-center font-bold tracking-widest">RENTAL RECEIPT</h1>
        <Line />

        <Row left="Receipt no" right={receiptNo} />
        <Row left="Date" right={show(booking.createdAt)} />
        <Row left="Customer" right={customer.name} />
        <Row left="Phone" right={customer.phone} />

        <Line />
        <p className="font-bold">{booking.carId?.displayName || "Car removed"}</p>
        {booking.carId?.registration && <p>Plate: {booking.carId.registration}</p>}
        <p>{booking.drivingOption === "driver" ? "With driver" : "Self drive"}</p>
        <p>Pickup: {show(booking.startDate)}</p>
        <p>Return due: {show(booking.endDate)}</p>
        {booking.returnedOn && <p>Returned: {show(booking.returnedOn)}</p>}

        <Line />
        {perKm ? (
          <>
            <Row left={hasFinal ? `${booking.actualKm} km x ${formatRupees(booking.ratePaise)}` : "Trip (minimum)"} right={formatRupees(base)} />
          </>
        ) : (
          <Row left={`${booking.days} day x ${formatRupees(booking.ratePaise)}`} right={formatRupees(base)} />
        )}
        {booking.extraDays > 0 && (
          <>
            {booking.extraRentPaise > 0 && (
              <Row left={`Extra rent ${booking.extraDays} day x ${formatRupees(booking.ratePaise)}`} right={formatRupees(booking.extraRentPaise)} />
            )}
            <Row left={`Late penalty ${booking.extraDays} day x ${formatRupees(booking.penaltyPerDayPaise)}`} right={formatRupees(booking.penaltyPaise)} />
          </>
        )}

        <Line bold />
        <Row left="TOTAL" right={formatRupees(total)} big />
        <Line bold />

        {booking.payments?.length > 0 && (
          <>
            <p className="font-bold">Payments received</p>
            {booking.payments.map((payment) => (
              <Row
                key={payment._id}
                left={`${show(payment.paidAt)} ${payment.method === "cash" ? "Cash" : "Online"}`}
                right={formatRupees(payment.amountPaise)}
              />
            ))}
            <Line />
          </>
        )}
        <Row left="Paid" right={formatRupees(paid)} />
        <Row left="Balance due" right={formatRupees(balance)} big />

        <p className="mt-4 border-2 border-stone-900 py-1 text-center text-base font-bold tracking-widest uppercase">
          {booking.status === "cancelled" ? "Cancelled" : status === "paid" ? "Paid" : status === "partial" ? "Part paid" : "Unpaid"}
        </p>

        <Line />
        <p className="text-center text-xs">Late return: extra day rent + penalty per day.</p>
        <p className="mt-3 text-center font-bold">THANK YOU, DRIVE SAFE!</p>
        <p className="text-center text-xs">{CONTACT.email}</p>
        <p className="mt-3 text-center text-lg tracking-[0.3em]">||| || ||| | |||| ||</p>
      </div>
    </div>
  );
}

// Dashed line between receipt sections
function Line({ bold }) {
  return <div className={`my-3 border-t ${bold ? "border-solid border-stone-900" : "border-dashed border-stone-500"}`} />;
}

// One receipt line: text on the left, amount on the right
function Row({ left, right, big }) {
  return (
    <div className={`flex justify-between gap-3 ${big ? "text-base font-bold" : ""}`}>
      <span className="min-w-0 break-words">{left}</span>
      <span className="max-w-[60%] shrink-0 text-right break-words">{right}</span>
    </div>
  );
}
