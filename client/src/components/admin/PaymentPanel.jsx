import { useState } from "react";
import { FileText, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import { MoneyLine, Panel, showDateTime } from "./Detail.jsx";
import StatusBadge from "./StatusBadge.jsx";
import Choice from "../ui/Choice.jsx";
import Button from "../ui/Button.jsx";
import Input from "../ui/Input.jsx";
import { formatRupees, paymentSummary } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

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

  const canPay = !closed && (sum.balance > 0 || (booking.pricingType === "perKm" && booking.finalPaise == null));

  return (
    <Panel title="Payment" aside={closed ? <StatusBadge status="cancelled" /> : <StatusBadge status={sum.status} />}>
      <dl>
        <MoneyLine label="Total">{formatRupees(sum.total)}</MoneyLine>
        <MoneyLine label="Received">{formatRupees(sum.paid)}</MoneyLine>
        {sum.fuel > 0 && <MoneyLine label="Fuel the customer paid">− {formatRupees(sum.fuel)}</MoneyLine>}
        <MoneyLine strong label={sum.back > 0 ? "Give back to the customer" : "Still to pay"}>{formatRupees(sum.back || sum.balance)}</MoneyLine>
      </dl>

      {booking.payments?.length > 0 && (
        <ul className="mt-3 divide-y divide-stone-200 rounded-2xl bg-stone-100 px-4 text-sm">
          {booking.payments.map((payment) => (
            <li key={payment._id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="font-bold text-stone-900">{formatRupees(payment.amountPaise)} {payment.method === "cash" ? "in cash" : "online"}</p>
                <p className="text-xs break-words text-stone-600">{[showDateTime(payment.paidAt), payment.reference && `Ref ${payment.reference}`, payment.note].filter(Boolean).join(", ")}</p>
              </div>
              <button type="button" onClick={() => remove(payment)} aria-label="Remove payment" title="Remove payment" className="grid size-11 shrink-0 place-items-center rounded-lg text-stone-600 hover:bg-red-100 hover:text-red-700"><Trash2 className="size-5" aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}

      {canPay && (
        <form onSubmit={save} className="mt-5 space-y-4">
          <Choice label="How did the customer pay?" value={method} onChange={setMethod} options={[{ value: "cash", label: "Cash" }, { value: "online", label: "Online (UPI or bank)" }]} />
          <Input label="Amount received (₹)" type="number" min="1" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={sum.balance ? String(sum.balance / 100) : "0"} hint={sum.balance ? `Leave empty if the full ${formatRupees(sum.balance)} was paid.` : undefined} />
          {method === "online" && <Input label="UPI or bank reference" value={reference} onChange={(e) => setReference(e.target.value)} maxLength={60} />}
          <Input label="Note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="You can leave this empty" />
          {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
          <Button type="submit" size="lg" className="w-full" loading={saving}>Save payment</Button>
        </form>
      )}

      <Button variant="secondary" size="lg" to={`/bookings/${booking._id}/invoice`} className="mt-3 w-full"><FileText className="size-5" aria-hidden="true" /> See or print the bill</Button>
    </Panel>
  );
}
