import { useState } from "react";
import { FileText, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import { Panel, showDateTime } from "./Detail.jsx";
import Button from "../ui/Button.jsx";
import Input from "../ui/Input.jsx";
import { formatRupees, paymentSummary } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

const statusStyle = {
  unpaid: "bg-red-50 text-red-700",
  partial: "bg-amber-50 text-amber-800",
  paid: "bg-emerald-50 text-emerald-700",
};

// Admin: collect money at the office (cash or online), see what was paid, open the invoice.
// `onChange()` reloads the booking after a payment is saved or removed.
export default function PaymentPanel({ booking, onChange }) {
  const sum = paymentSummary(booking);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const closed = booking.status === "cancelled";

  async function save(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await bookingApi.addPayment(booking._id, { amount: amount || sum.balance / 100, method, reference, note });
      toast.success("Payment saved");
      setAmount("");
      setReference("");
      setNote("");
      onChange();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove(payment) {
    if (!window.confirm(`Remove this payment of ${formatRupees(payment.amountPaise)}?`)) return;
    try {
      await bookingApi.removePayment(booking._id, payment._id);
      toast.success("Payment removed");
      onChange();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <Panel
      title="Payment"
      aside={<span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle[sum.status]}`}>{sum.status}</span>}
    >
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between"><dt className="text-stone-500">Total</dt><dd className="font-medium text-stone-900">{formatRupees(sum.total)}</dd></div>
        <div className="flex justify-between"><dt className="text-stone-500">Received</dt><dd className="font-medium text-emerald-700">{formatRupees(sum.paid)}</dd></div>
        <div className="flex justify-between border-t border-stone-100 pt-2"><dt className="font-semibold text-stone-900">Balance due</dt><dd className="font-semibold text-stone-900">{formatRupees(sum.balance)}</dd></div>
      </dl>

      {booking.payments?.length > 0 && (
        <ul className="mt-4 divide-y divide-stone-100 rounded-2xl border border-stone-200 text-sm">
          {booking.payments.map((payment) => (
            <li key={payment._id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium text-stone-900">
                  {formatRupees(payment.amountPaise)} <span className="font-normal text-stone-500">· {payment.method === "cash" ? "Cash" : "Online"}</span>
                </p>
                <p className="truncate text-xs text-stone-500">
                  {showDateTime(payment.paidAt)}
                  {payment.reference ? ` · Ref ${payment.reference}` : ""}
                  {payment.note ? ` · ${payment.note}` : ""}
                </p>
              </div>
              <button type="button" onClick={() => remove(payment)} aria-label="Remove payment" className="grid size-11 shrink-0 place-items-center rounded-full text-stone-400 hover:bg-red-50 hover:text-red-600">
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!closed && sum.balance > 0 || (!closed && booking.pricingType === "perKm" && booking.finalPaise == null) ? (
        <form onSubmit={save} className="mt-5 space-y-3">
          <p className="text-xs font-medium tracking-wider text-stone-500 uppercase">Collect payment</p>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Payment method">
            {[["cash", "Cash"], ["online", "Online (UPI / bank)"]].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={method === value}
                onClick={() => setMethod(value)}
                className={`min-h-11 rounded-xl border px-3 text-sm font-medium transition ${method === value ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 text-stone-700 hover:border-stone-500"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <Input
            label="Amount received (₹)"
            type="number"
            min="1"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={sum.balance ? String(sum.balance / 100) : "0"}
            hint="Leave empty to take the full balance."
          />
          {method === "online" && <Input label="Transaction / UPI reference" value={reference} onChange={(e) => setReference(e.target.value)} maxLength={60} />}
          <Input label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <Button type="submit" size="lg" className="w-full" loading={saving}>Save payment</Button>
        </form>
      ) : (
        !closed && <p className="mt-4 text-sm text-emerald-700">Fully paid.</p>
      )}

      <Link to={`/bookings/${booking._id}/invoice`} className="mt-4 flex items-center justify-center gap-2 rounded-full border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-50">
        <FileText className="size-4" aria-hidden="true" /> View / print invoice
      </Link>
    </Panel>
  );
}
