import { useState } from "react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import { Dialog } from "../../storefront/ui.jsx";
import { getErrorMessage } from "../../utils/errors.js";

const WORDS = { 1: "Poor", 2: "Fair", 3: "Good", 4: "Very good", 5: "Excellent" };

// The star form for the driver of a finished trip. onSaved gets the saved rating.
export function RateDialog({ booking: b, open, onClose, onSaved, intro, later = "Go back" }) {
  const [stars, setStars] = useState(b.driverRating?.stars || 0);
  const [comment, setComment] = useState(b.driverRating?.comment || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const name = b.driverId.name, title = `rateT${b._id}`;
  const close = () => { setError(""); onClose(); };
  async function submit(e) {
    e.preventDefault();
    if (!stars) return setError("Please choose a star rating");
    setBusy(true);
    setError("");
    try {
      const rating = (await bookingApi.rateDriver(b._id, { stars, comment: comment.trim() })).booking.driverRating;
      toast.success("Thank you for your rating");
      onSaved(rating);
    } catch (err) { setError(getErrorMessage(err)); } finally { setBusy(false); }
  }
  return (
    <Dialog open={open} onClose={close} aria-labelledby={title}>
      <h2 id={title} style={{ textAlign: "left" }}>How was {name}?</h2>
      {intro && <p style={{ textAlign: "left" }}>{intro}</p>}
      <form className="stack" style={{ textAlign: "left" }} onSubmit={submit} noValidate>
        <fieldset className="stars"><legend>Your rating</legend>
          <div>{[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= stars ? "on" : undefined}><input type="radio" name={title} value={n} checked={stars === n} onChange={() => { setStars(n); setError(""); }} /><span className="vh">{n} {n === 1 ? "star" : "stars"}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.900 5.900 6.500.900-4.700 4.600 1.100 6.500L12 17.400l-5.800 3.100 1.100-6.500L2.600 9.400l6.500-.900Z" /></svg></label>
          ))}<b aria-live="polite">{WORDS[stars] || "Tap a star"}</b></div>
        </fieldset>
        <label className="field"><span>Say something about the driver</span><textarea rows={4} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="You can leave this empty. The driver can read it." /></label>
        <p className="err" role="alert">{error}</p>
        <div className="row"><button type="submit" className="btn big" disabled={busy}>{busy ? "Please wait…" : "Send rating"}</button><button type="button" className="btn big line" onClick={close}>{later}</button></div>
      </form>
    </Dialog>
  );
}

// In My trips: add the rating at any time after the trip, or change it
export default function RateDriver({ booking: b }) {
  const [mine, setMine] = useState(null);
  const [open, setOpen] = useState(false);
  const saved = mine || (b.driverRating?.stars ? b.driverRating : null);
  return (
    <>
      {saved
        ? <><span className="hint">You gave {saved.stars} of 5 stars</span><button type="button" className="linkish" onClick={() => setOpen(true)}>Change review</button></>
        : <button type="button" className="btn" onClick={() => setOpen(true)}>Rate your driver</button>}
      {open && <RateDialog booking={mine ? { ...b, driverRating: mine } : b} open onClose={() => setOpen(false)} onSaved={(rating) => { setMine(rating); setOpen(false); window.dispatchEvent(new Event("rated")); }} />}
    </>
  );
}
