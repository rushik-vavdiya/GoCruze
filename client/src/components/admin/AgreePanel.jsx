import { useState } from "react";
import { Check, X } from "lucide-react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import { Panel, showDateTime } from "./Detail.jsx";
import StatusBadge from "./StatusBadge.jsx";
import Button from "../ui/Button.jsx";
import Input from "../ui/Input.jsx";
import { formatRupees, openBills, paymentSummary } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

const words = { yes: ["verified", "Agrees"], no: ["rejected", "Does not agree"] };

// Admin: the driver says the trip is finished. When the admin and the customer both agree, the car comes back (see RidePanels.jsx).
export default function AgreePanel({ booking: b, onChange, children, className }) {
  const [saying, setSaying] = useState(false); // writing why not
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const mine = b.finishByAdmin, theirs = b.finishByCustomer;

  async function answer(body, key) {
    setBusy(key);
    try {
      const { booking } = await bookingApi.answerFinish(b._id, body);
      toast.success(booking.agreedAt ? "Both agree. Now the car comes back." : body.agree ? "Saved. Now the customer has to agree." : "Saved. The driver and the customer were told.");
      setSaying(false);
      onChange();
    } catch (err) { toast.error(getErrorMessage(err)); onChange(); } finally { setBusy(""); }
  }

  const sum = paymentSummary(b), open = openBills(b).length;
  const row = (who, value) => {
    const [status, label] = words[value] || ["pending", "No answer yet"];
    return <li className="flex items-center justify-between gap-4 py-2.5"><span className="font-bold text-stone-900">{who}</span><StatusBadge status={status} label={label} /></li>;
  };
  return (
    <Panel title="Is the trip finished?" className={className}>
      <p className="text-base text-stone-900">{b.driverId?.name || "The driver"} says yes, since {showDateTime(b.finishAskedAt)}.{b.pricingType === "perKm" && <> Driven: <b>{b.actualKm} km</b> (meter {b.startOdometer} to {b.endOdometer}). Bill: <b>{formatRupees(b.finalPaise)}</b>.</>} When you and the customer both agree, the car comes back and the customer pays.</p>
      <ul className="mt-3 divide-y divide-stone-200 rounded-2xl bg-stone-100 px-4 text-sm">{row("You (office)", mine)}{row(b.userId?.name || "Customer", theirs)}</ul>
      <p className="mt-3 text-sm text-stone-900">{sum.fuel > 0 && <>Fuel cut from the rent: <b>{formatRupees(sum.fuel)}</b>. </>}{sum.back > 0 ? <>Give back to the customer: <b>{formatRupees(sum.back)}</b>.</> : <>The customer still pays: <b>{formatRupees(sum.balance)}</b>.</>}</p>
      {open > 0 && <p className="mt-3 rounded-xl bg-amber-200 px-4 py-3 text-sm font-bold text-stone-900">{open === 1 ? "One fuel bill waits" : `${open} fuel bills wait`} for your answer below. Answer first, so the money is right.</p>}
      {b.match?.state === "check" && <p className="mt-3 rounded-xl bg-red-100 px-4 py-3 text-sm font-bold text-red-900">First look at “Proof match” below. Some numbers do not fit together.</p>}
      {b.finishNote && <p className="mt-3 text-sm break-words text-red-800">Reason: {b.finishNote}</p>}
      {saying ? (
        <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); answer({ agree: false, note }, "no"); }}>
          <Input label="Why not?" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="The car is not back, or the km are wrong" autoFocus />
          <div className="flex gap-2.5"><Button variant="secondary" onClick={() => setSaying(false)}>Back</Button><Button type="submit" className="flex-1" loading={busy === "no"}>Send</Button></div>
        </form>
      ) : (
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          {mine !== "yes" && <Button size="lg" loading={busy === "yes"} disabled={!!busy} onClick={() => answer({ agree: true }, "yes")}><Check className="size-5" aria-hidden="true" /> Yes, I agree</Button>}
          {mine !== "no" && <Button size="lg" variant="secondary" disabled={!!busy} onClick={() => setSaying(true)}><X className="size-5" aria-hidden="true" /> {mine === "yes" ? "Change to no" : "No"}</Button>}
          {children}
        </div>
      )}
    </Panel>
  );
}
