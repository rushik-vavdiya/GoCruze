import { useEffect, useState } from "react";
import { PenLine, Star, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as reviewApi from "../../api/review.api.js";
import { useAuth } from "../../context/AuthContext.js";
import useAuthModal from "../../hooks/useAuthModal.js";
import Button from "../ui/Button.jsx";
import Modal from "../ui/Modal.jsx";
import Avatar from "../Avatar.jsx";
import { getErrorMessage } from "../../utils/errors.js";

const ratingWords = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

export default function WriteReview({ onSaved }) {
  const { user } = useAuth();
  const { openAuth } = useAuthModal();
  const [myReview, setMyReview] = useState(null);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) {
      setMyReview(null);
      setRating(0);
      setComment("");
      return;
    }

    reviewApi
      .getMyReview()
      .then((result) => {
        setMyReview(result.review);
        if (result.review) {
          setRating(result.review.rating);
          setComment(result.review.comment || "");
        }
      })
      .catch(() => {});
  }, [user]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!user) {
      openAuth("login");
      return;
    }
    if (!rating) {
      setError("Please choose a star rating");
      return;
    }

    setError("");
    setSaving(true);
    try {
      const body = { rating, comment: comment.trim() };
      if (myReview) {
        const result = await reviewApi.updateReview(myReview._id, body);
        setMyReview(result.review);
        toast.success("Your review was updated");
      } else {
        const result = await reviewApi.createReview(body);
        setMyReview(result.review);
        toast.success("Thank you for your review");
      }
      onSaved();
      setOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete your review?")) return;
    try {
      await reviewApi.deleteReview(myReview._id);
      setMyReview(null);
      setRating(0);
      setComment("");
      toast.success("Your review was deleted");
      onSaved();
      setOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const shownRating = hover || rating;

  function openForm() {
    if (!user) {
      openAuth("login");
      return;
    }
    setOpen(true);
  }

  return (
    <>
      <div id="write-review" className="mt-12 flex flex-col items-start justify-between gap-5 rounded-2xl bg-stone-900 px-6 py-7 sm:flex-row sm:items-center sm:px-10 sm:py-8">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-amber-400/15 text-amber-400">
            <PenLine className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-3xl leading-tight text-white">{myReview ? "Thanks for your review." : "How was your trip with us?"}</h3>
            <p className="mt-1 text-[15px] text-stone-300">
              {myReview ? "You can change your rating or comment at any time." : "Tell other drivers about the car, the pickup and the service."}
            </p>
          </div>
        </div>
        <button type="button" onClick={openForm} className="inline-flex min-h-12 w-full shrink-0 items-center justify-center rounded-lg bg-amber-400 px-6 text-sm font-medium text-stone-900 transition hover:bg-amber-300 sm:w-auto">
          {myReview ? "Edit your review" : "Write a review"}
        </button>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} labelledBy="write-review-title" width="max-w-[520px]">
        <form onSubmit={handleSubmit}>
          <p className="text-xs font-medium tracking-[0.14em] text-amber-600 uppercase">{myReview ? "Edit review" : "Write a review"}</p>
          <h2 id="write-review-title" className="mt-2 pr-8 font-display text-3xl leading-tight text-stone-900 sm:text-4xl">
            {myReview ? "Update your review" : "How was your trip?"}
          </h2>
          {user && (
            <div className="mt-4 flex items-center gap-3">
              <Avatar user={user} size="sm" />
              <p className="text-sm text-stone-600">Posting as <span className="font-medium text-stone-900">{user.name}</span></p>
            </div>
          )}

          <p className="mt-6 text-[13px] font-medium text-stone-700">Your rating</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    setRating(n);
                    setError("");
                  }}
                  onMouseEnter={() => setHover(n)}
                  className="rounded p-0.5 transition hover:scale-110"
                  aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
                >
                  <Star className={`size-8 ${n <= shownRating ? "fill-amber-400 text-amber-400" : "text-stone-300"}`} />
                </button>
              ))}
            </div>
            <span className="text-sm font-medium text-stone-600">{ratingWords[shownRating] || "Tap a star"}</span>
          </div>
          {error && <p className="mt-2 text-xs text-red-700">{error}</p>}

          <label htmlFor="review-comment" className="mt-5 mb-1.5 block text-[13px] font-medium text-stone-700">
            Your review
          </label>
          <textarea
            id="review-comment"
            rows={5}
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="The car was clean, pickup was quick and the price was clear..."
            className="block w-full resize-none rounded-md border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10"
          />
          <p className="mt-1.5 text-right text-xs text-stone-400">{comment.length}/1000</p>

          {myReview?.status === "hidden" && (
            <p className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">Your review is hidden from the website right now.</p>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            {myReview ? (
              <button type="button" onClick={handleDelete} className="inline-flex min-h-11 items-center gap-1.5 text-sm text-stone-500 transition hover:text-red-700">
                <Trash2 className="size-4" aria-hidden="true" />
                Delete review
              </button>
            ) : (
              <span className="text-xs text-stone-500">Each account can write one review.</span>
            )}
            <Button type="submit" size="lg" loading={saving}>
              {myReview ? "Update review" : "Post review"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
