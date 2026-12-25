import { useState } from "react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import { Dialog } from "../../storefront/ui.jsx";
import { formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

// The driver says the trip is finished. The customer agrees or says no.
export default function AgreeBox({ booking: b, onChange }) {
  const [asking, setAsking] = useState(false); // the box for "no"
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const mine = b.finishByCustomer, title = `noT${b._id}`;

  async function answer(agree) {
    setBusy(true);
    setError("");
    try {
      await bookingApi.answerFinish(b._id, { agree, ...(!agree && { note: note.trim() }) });
      toast.success(agree ? "Thank you. Our office checks it too." : "We told our office and your driver.");
      setAsking(false);
      await onChange?.();
    } catch (err) { setError(getErrorMessage(err)); } finally { setBusy(false); }
  }

  return (
    <div className="meter-box agree">
      <h4>{mine === "yes" ? "You agreed that the trip is finished" : mine === "no" ? "You said the trip is not finished" : "Is your trip finished?"}</h4>
      <p>{mine === "yes" ? (b.finishByAdmin === "no" ? "Our office checks something first. We will contact you." : "Our office checks it too. Then the car comes back and you pay.")
        : mine === "no" ? "Our office will contact you. If all is fine now, you can still agree."
        : `${b.driverId?.name || "Your driver"} says the trip is finished.${b.pricingType === "perKm" ? ` You drove ${b.actualKm} km, that makes ${formatRupees(b.finalPaise)}.` : ""} Do you agree?`}</p>
      {!asking && <p className="err" role="alert">{error}</p>}
      {mine !== "yes" && (
        <div className="row">
          <button type="button" className="btn" disabled={busy} onClick={() => answer(true)}>{busy && !asking ? "Please wait…" : "Yes, I agree"}</button>
          {mine !== "no" && <button type="button" className="btn line" disabled={busy} onClick={() => { setError(""); setAsking(true); }}>No</button>}
        </div>
      )}
      <Dialog open={asking} onClose={() => setAsking(false)} aria-labelledby={title}>
        <h2 id={title} style={{ textAlign: "left" }}>What is not right?</h2>
        <form className="stack" style={{ textAlign: "left" }} onSubmit={(e) => { e.preventDefault(); answer(false); }}>
          <label className="field"><span>Tell us in a few words</span><textarea rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="The trip goes on, or the km are wrong" /></label>
          <p className="err" role="alert">{error}</p>
          <div className="row"><button type="submit" className="btn big" disabled={busy}>{busy ? "Please wait…" : "Send"}</button><button type="button" className="btn big line" onClick={() => setAsking(false)}>Go back</button></div>
        </form>
      </Dialog>
    </div>
  );
}
