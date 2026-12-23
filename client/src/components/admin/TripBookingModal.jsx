import { Ban, Check, Mail, Phone, Trash2, Undo2 } from "lucide-react";
import Modal from "../ui/Modal.jsx";
import Button from "../ui/Button.jsx";
import { formatDate, formatRupees, tripDates } from "../../utils/format.js";

export const statusStyle = { pending: "bg-amber-100 text-amber-800", confirmed: "bg-emerald-100 text-emerald-800", cancelled: "bg-stone-200 text-stone-600" };
export const StatusPill = ({ status }) => <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyle[status]}`}>{status[0].toUpperCase() + status.slice(1)}</span>;

const Row = ({ label, children }) => (
  <div className="flex justify-between gap-4 border-t border-stone-100 py-3 text-sm first:border-t-0"><dt className="text-stone-500">{label}</dt><dd className="text-right font-medium text-stone-900">{children}</dd></div>
);

// Admin: everything about one booking, with the next step as a big button.
export default function TripBookingModal({ booking, onClose, onStatus, onDelete }) {
  if (!booking) return null;
  const done = (fn) => async () => { await fn(); onClose(); };
  return (
    <Modal open onClose={onClose} labelledBy="trip-booking-title" width="max-w-[480px]">
      <div className="flex items-center gap-3">
        <h2 id="trip-booking-title" className="text-lg font-semibold text-stone-900">Booking {booking.ref}</h2>
        <StatusPill status={booking.status} />
      </div>
      <p className="mt-1 text-sm text-stone-500">Booked on {formatDate(booking.createdAt)}</p>

      <dl className="mt-5">
        <Row label="Trip">{booking.trip ? <>{booking.trip.title}<span className="block text-xs font-normal text-stone-500">{tripDates({ ...booking.trip, endDate: new Date(new Date(booking.trip.startDate).getTime() + (booking.trip.days - 1) * 86400000) })}</span></> : "Trip deleted"}</Row>
        <Row label="Customer">{booking.name}</Row>
        <Row label="Members">{booking.members}</Row>
        <Row label="Total">{formatRupees(booking.total * 100)}</Row>
        {booking.note && <Row label="Note"><span className="font-normal">{booking.note}</span></Row>}
      </dl>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <a href={`tel:${booking.phone}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-stone-300 text-sm font-medium text-stone-800 hover:bg-stone-50"><Phone className="size-4" aria-hidden="true" /> {booking.phone}</a>
        <a href={`mailto:${booking.email}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-stone-300 text-sm font-medium text-stone-800 hover:bg-stone-50"><Mail className="size-4" aria-hidden="true" /> Email</a>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-5">
        <Button variant="ghost" onClick={done(() => onDelete(booking))} className="text-red-700 hover:bg-red-50"><Trash2 className="size-4" aria-hidden="true" /> Delete</Button>
        <div className="flex gap-2">
          {booking.status === "cancelled" ? (
            <Button variant="secondary" onClick={done(() => onStatus(booking, "pending"))}><Undo2 className="size-4" aria-hidden="true" /> Bring back</Button>
          ) : (
            <Button variant="secondary" onClick={done(() => onStatus(booking, "cancelled"))}><Ban className="size-4" aria-hidden="true" /> Cancel booking</Button>
          )}
          {booking.status === "pending" && <Button variant="accent" onClick={done(() => onStatus(booking, "confirmed"))}><Check className="size-4" aria-hidden="true" /> Confirm</Button>}
        </div>
      </div>
    </Modal>
  );
}
