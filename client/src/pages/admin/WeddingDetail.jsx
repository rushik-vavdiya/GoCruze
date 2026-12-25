import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Check, CheckCheck, Trash2, Undo2 } from "lucide-react";
import toast from "react-hot-toast";
import * as weddingApi from "../../api/wedding.api.js";
import { BackLink, Check as Line, DetailHeader, Facts, MoneyLine, Panel, showDate, showDateTime } from "../../components/admin/Detail.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import { ErrorState } from "../../components/ui/EmptyState.jsx";
import Button from "../../components/ui/Button.jsx";
import Input from "../../components/ui/Input.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import { formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";
import { useLive } from "../../live/live.js";

const rupees = (n) => formatRupees(n * 100);
const contact = "flex min-h-12 items-center justify-center gap-2 rounded-[10px] border-2 border-stone-900 bg-white px-2 pt-0.5 text-sm font-bold text-stone-900 transition-colors hover:bg-stone-900 hover:text-white";
const waNumber = (phone) => { const d = phone.replace(/\D/g, ""); return d.length === 10 ? `91${d}` : d; };
const formOf = (b) => ({ date: b.date.slice(0, 10), city: b.city, place: b.place, count: String(b.count), finalPrice: b.finalPrice === null ? "" : String(b.finalPrice), paid: String(b.paid), adminNote: b.adminNote });
const said = { confirmed: "Booking confirmed. The customer gets an email.", cancelled: "Booking cancelled. The customer gets an email.", completed: "Marked as completed", pending: "The booking is waiting again" };

function check(v) {
  const wrong = {}, whole = (x) => /^\d+$/.test(x);
  if (!v.date) wrong.date = "Choose the date";
  if (!v.city.trim()) wrong.city = "Enter the city";
  if (!v.place.trim()) wrong.place = "Enter the place";
  if (!whole(v.count) || +v.count < 1 || +v.count > 50) wrong.count = "Enter a number from 1 to 50";
  if (v.finalPrice !== "" && !whole(v.finalPrice)) wrong.finalPrice = "Enter a whole number";
  if (!whole(v.paid || "0")) wrong.paid = "Enter a whole number";
  else if (v.finalPrice !== "" && +v.paid > +v.finalPrice) wrong.paid = "This is more than the final price";
  return wrong;
}

// Admin: one wedding booking. Agree the price, confirm, write down the money, finish.
export default function WeddingDetail() {
  const { id } = useParams(), navigate = useNavigate();
  const [booking, setBooking] = useState(null), [form, setForm] = useState(null);
  const [wrong, setWrong] = useState({}), [busy, setBusy] = useState(""), [error, setError] = useState("");

  const show = (b) => { setBooking(b); setForm(formOf(b)); setWrong({}); };
  const load = useCallback(() => { setError(""); weddingApi.getWedding(id).then(show).catch((err) => setError(getErrorMessage(err))); }, [id]);
  useEffect(() => { load(); }, [load]);
  // Another admin changed it. Not while this form has unsaved text, so nothing typed gets lost.
  useLive(["weddings"], () => { if (booking && !busy && JSON.stringify(form) === JSON.stringify(formOf(booking))) weddingApi.getWedding(id).then(show).catch(() => {}); });

  if (error) return <ErrorState title="Could not load this booking" text={error} onRetry={load} />;
  if (!booking) return <div className="space-y-4"><Skeleton className="h-32 w-full" /><Skeleton className="h-96 w-full" /></div>;

  const flight = booking.kind === "helicopter", b = booking;
  const changed = JSON.stringify(form) !== JSON.stringify(formOf(b));
  const field = (name) => ({ value: form[name], error: wrong[name], onChange: (e) => { setForm({ ...form, [name]: e.target.value }); setWrong({ ...wrong, [name]: "" }); } });
  const over = b.date.slice(0, 10) < new Date().toISOString().slice(0, 10);

  // Saves the form too, so a price typed just before "Confirm" is never lost
  async function save(status) {
    const errors = check(form);
    if (status === "confirmed" && form.finalPrice === "") errors.finalPrice = "Enter the price you agreed with the customer";
    setWrong(errors);
    if (Object.keys(errors).length) return toast.error("Check the fields marked in red");
    if (status === "cancelled" && !window.confirm(`Cancel the booking of ${b.name}? They get an email about it.`)) return;
    setBusy(status || "save");
    try {
      const body = changed ? { ...form, count: +form.count, finalPrice: form.finalPrice === "" ? null : +form.finalPrice, paid: +form.paid || 0 } : {};
      if (status === "confirmed") Object.assign(body, { finalPrice: +form.finalPrice, paid: +form.paid || 0 });
      if (status) body.status = status;
      show(await weddingApi.updateWedding(b._id, body));
      toast.success(status ? said[status] : "Saved");
    } catch (err) { toast.error(getErrorMessage(err)); }
    setBusy("");
  }
  async function remove() {
    if (!window.confirm(`Delete the booking of ${b.name}? This cannot be undone.`)) return;
    try { await weddingApi.deleteWedding(b._id); toast.success("Booking deleted"); navigate("/admin/weddings"); } catch (err) { toast.error(getErrorMessage(err)); }
  }

  const step = {
    pending: "Call the customer, agree the price, write it below and confirm.",
    confirmed: over ? "The wedding day is over. Mark it as completed when all the money has come in." : "All set. Write down the payments as they come in.",
    completed: "This booking is finished.",
    cancelled: "This booking was cancelled.",
  }[b.status];
  const act = (status, text, Icon, variant) => <Button size="lg" variant={variant} loading={busy === status} disabled={!!busy} onClick={() => save(status)}>{Icon && <Icon className="size-5" aria-hidden="true" />} {text}</Button>;
  const message = `Hi ${b.name}, this is GoCruze about your ${flight ? "helicopter" : "wedding convoy"} booking for ${showDate(b.date, { timeZone: "UTC" })}.`;

  return (
    <div className="space-y-3">
      <BackLink to="/admin/weddings">All wedding bookings</BackLink>
      <DetailHeader title={b.name} text={`${flight ? "Helicopter" : "Convoy"}: ${b.package}, ${showDate(b.date, { timeZone: "UTC" })} in ${b.city}`}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <StatusBadge status={b.status} />
          <p><span className="block font-display text-[2rem] leading-none tabular-nums">{b.finalPrice === null ? "Not set" : rupees(b.finalPrice)}</span><span className="text-sm">final price</span></p>
        </div>
      </DetailHeader>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-4">
          <Panel title="What to do now">
            <p className="text-base text-stone-900">{step}</p>
            {b.sameDay > 0 && b.status === "pending" && <ul className="mt-3"><Line tone="warn">{b.sameDay} other {flight ? "helicopter" : "convoy"} {b.sameDay === 1 ? "booking is" : "bookings are"} already confirmed for this day.</Line></ul>}
            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              {b.status === "pending" && act("confirmed", "Confirm booking", Check)}
              {b.status === "confirmed" && act("completed", "Mark as completed", CheckCheck, over ? "primary" : "secondary")}
              {b.status === "completed" && act("confirmed", "Open it again", Undo2, "secondary")}
              {b.status === "cancelled" && act("pending", "Bring back", Undo2, "secondary")}
              {["pending", "confirmed"].includes(b.status) && act("cancelled", "Cancel booking", null, "danger")}
            </div>
          </Panel>

          <Panel title="Price and plan" description="Change these after you talk to the customer.">
            <form noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Final price (₹)" inputMode="numeric" hint={b.shownPrice ? `The website showed ${rupees(b.shownPrice)} + GST` : "The full amount the customer pays"} {...field("finalPrice")} />
                <Input label="Paid so far (₹)" inputMode="numeric" {...field("paid")} />
                <Input label="Wedding date" type="date" {...field("date")} />
                <Input label={flight ? "Passengers" : "Days"} inputMode="numeric" {...field("count")} />
                <Input label="City" {...field("city")} />
                <Input label={flight ? "Venue" : "Pickup point"} {...field("place")} />
                <Textarea label="Note for your team" rows={3} maxLength={2000} hint="The customer does not see this." className="sm:col-span-2" {...field("adminNote")} />
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Button type="submit" loading={busy === "save"} disabled={!changed || !!busy} className="max-sm:grow">Save changes</Button>
                {changed && <Button variant="ghost" onClick={() => show(b)}>Undo</Button>}
              </div>
            </form>
          </Panel>
        </div>

        <aside className="space-y-4">
          {b.finalPrice !== null && <Panel title="Money"><dl><MoneyLine label="Final price">{rupees(b.finalPrice)}</MoneyLine><MoneyLine label="Paid">{rupees(b.paid)}</MoneyLine><MoneyLine strong label="Left to pay">{rupees(Math.max(0, b.finalPrice - b.paid))}</MoneyLine></dl></Panel>}
          <Panel title="Customer">
            <div className="mb-3 grid grid-cols-3 gap-2">
              <a href={`tel:${b.phone}`} className={contact}>Call</a>
              <a href={`https://wa.me/${waNumber(b.phone)}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className={contact}>WhatsApp</a>
              <a href={`mailto:${b.email}`} className={contact}>Email</a>
            </div>
            <Facts items={[
              ["Phone", b.phone], ["Email", b.email], ["Package", b.package], ["In the package", b.details],
              ["Customer note", b.note && <span className="whitespace-pre-line">{b.note}</span>], ["Asked on", showDateTime(b.createdAt)], ["Booking number", `#${b.ref}`],
            ]} />
            <Button variant="ghost" className="mt-3 !text-red-700" onClick={remove}><Trash2 className="size-5" aria-hidden="true" /> Delete booking</Button>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
