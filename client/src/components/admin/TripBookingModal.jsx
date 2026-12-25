import { Ban, Check, Mail, Phone, Trash2, Undo2 } from "lucide-react";
import { Facts } from "./Detail.jsx";
import StatusBadge from "./StatusBadge.jsx";
import Modal from "../ui/Modal.jsx";
import Button from "../ui/Button.jsx";
import { formatDate, formatRupees, tripDates } from "../../utils/format.js";

const contact = "inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] border-2 border-stone-900 bg-white pt-0.5 text-sm font-bold text-stone-900 transition-colors hover:bg-stone-900 hover:text-white";

// Admin: everything about one booking, with the next step as a big button.
export default function TripBookingModal({ booking, onClose, onStatus, onDelete }) {
  if (!booking) return null;
  const done = (fn) => async () => { await fn(); onClose(); };
  return (
    <Modal open onClose={onClose} labelledBy="trip-booking-title" width="max-w-[480px]">
      <h2 id="trip-booking-title" className="pr-8 text-2xl text-stone-900">{booking.name}</h2>
      <p className="mt-2"><StatusBadge status={booking.status} /></p>

      <div className="mt-4">
        <Facts items={[
          ["Trip", booking.trip?.title || "Trip deleted"],
          ["Date", booking.trip && tripDates({ ...booking.trip, endDate: new Date(new Date(booking.trip.startDate).getTime() + (booking.trip.days - 1) * 86400000) })],
          ["People", booking.members],
          ["Total", formatRupees(booking.total * 100)],
          ["Phone", booking.phone],
          ["Email", booking.email],
          ["Note", booking.note],
          ["Booked on", formatDate(booking.createdAt)],
          ["Booking number", booking.ref],
        ]} />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <a href={`tel:${booking.phone}`} className={contact}><Phone className="size-5" aria-hidden="true" /> Call</a>
        <a href={`mailto:${booking.email}`} className={contact}><Mail className="size-5" aria-hidden="true" /> Email</a>
        {booking.status === "pending" && <Button size="lg" className="col-span-2" onClick={done(() => onStatus(booking, "confirmed"))}><Check className="size-5" aria-hidden="true" /> Confirm booking</Button>}
        {booking.status === "cancelled"
          ? <Button variant="secondary" onClick={done(() => onStatus(booking, "pending"))}><Undo2 className="size-5" aria-hidden="true" /> Bring back</Button>
          : <Button variant="danger" onClick={done(() => onStatus(booking, "cancelled"))}><Ban className="size-5" aria-hidden="true" /> Cancel</Button>}
        <Button variant="ghost" className="!text-red-700" onClick={done(() => onDelete(booking))}><Trash2 className="size-5" aria-hidden="true" /> Delete</Button>
      </div>
    </Modal>
  );
}
