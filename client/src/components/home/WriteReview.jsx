import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import * as reviewApi from "../../api/review.api.js";
import { useAuth } from "../../context/AuthContext.js";
import useAuthModal from "../../hooks/useAuthModal.js";
import { Dialog } from "../../storefront/ui.jsx";
import { getErrorMessage } from "../../utils/errors.js";

const WORDS = { 1: "Poor", 2: "Fair", 3: "Good", 4: "Very good", 5: "Excellent" };

// Button and form for the customer's own review. Each account has one, which can be changed or deleted.
export default function WriteReview({ onSaved }) {
  const { user } = useAuth();
  const { openAuth } = useAuthModal();
  const [mine, setMine] = useState(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);

  const fill = (review) => { setMine(review); setRating(review?.rating || 0); setComment(review?.comment || ""); };
  useEffect(() => {
    if (!user) return fill(null);
    let live = true;
    reviewApi.getMyReview().then((r) => live && fill(r.review)).catch(() => {});
    return () => { live = false; };
  }, [user]);

  const close = () => { setOpen(false); setSure(false); setError(""); };
  const send = async (job, text) => {
    setSaving(true);
    try {
      fill(await job());
      toast.success(text);
      onSaved();
      close();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  const submit = (e) => {
    e.preventDefault();
    if (!rating) return setError("Please choose a star rating");
    setError("");
    const body = { rating, comment: comment.trim() };
    send(async () => (mine ? await reviewApi.updateReview(mine._id, body) : await reviewApi.createReview(body)).review, mine ? "Your review was updated" : "Thank you for your review");
  };

  return (
    <>
      <button type="button" className="btn big line" onClick={() => (user ? setOpen(true) : openAuth("login"))}>{mine ? "Edit your review" : "Write a review"}</button>
      <Dialog open={open} onClose={close} aria-labelledby="reviewT">
        <h2 id="reviewT">{mine ? "Update your review" : "How was your trip?"}</h2>
        <form className="stack" onSubmit={submit} noValidate>
          <fieldset className="stars"><legend>Your rating</legend>
            <div>{[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className={n <= rating ? "on" : undefined}><input type="radio" name="rating" value={n} checked={rating === n} onChange={() => { setRating(n); setError(""); }} /><span className="vh">{n} {n === 1 ? "star" : "stars"}</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.900 5.900 6.500.900-4.700 4.600 1.100 6.500L12 17.400l-5.800 3.100 1.100-6.500L2.600 9.400l6.500-.900Z" /></svg></label>
            ))}<b aria-live="polite">{WORDS[rating] || "Tap a star"}</b></div>
          </fieldset>
          <label className="field"><span>Your review</span><textarea name="comment" rows={5} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="The car was clean, pickup was quick and the price was clear" /></label>
          {mine?.status === "hidden" && <p className="hint">Your review is hidden from the website right now.</p>}
          <p className="err" role="alert">{error}</p>
          <div className="row">
            <button type="submit" className="btn big" disabled={saving}>{saving ? "Please wait…" : mine ? "Update review" : "Post review"}</button>
            <button type="button" className="btn big line" onClick={close}>Go back</button>
            {mine && (sure
              ? <button type="button" className="btn big stop" disabled={saving} onClick={() => send(async () => { await reviewApi.deleteReview(mine._id); return null; }, "Your review was deleted")}>Yes, delete it</button>
              : <button type="button" className="linkish" onClick={() => setSure(true)}>Delete review</button>)}
          </div>
        </form>
      </Dialog>
    </>
  );
}
