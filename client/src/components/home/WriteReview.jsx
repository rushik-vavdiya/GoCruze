import { useEffect, useState } from "react";
import { MessageSquareHeart, Star, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as reviewApi from "../../api/review.api.js";
import { useAuth } from "../../context/AuthContext.js";
import useAuthModal from "../../hooks/useAuthModal.js";
import Button from "../ui/Button.jsx";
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
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const shownRating = hover || rating;

  return (
    <div id="write-review" className="mt-14 grid overflow-hidden rounded-2xl bg-stone-900 lg:grid-cols-[1fr_1.15fr]">
      <div className="flex flex-col justify-between px-7 py-10 sm:px-12 lg:py-14">
        <div>
          <span className="grid size-12 place-items-center rounded-full bg-amber-400/15 text-amber-400">
            <MessageSquareHeart className="size-6" />
          </span>
          <p className="mt-6 text-xs font-medium tracking-[0.14em] text-amber-400 uppercase">Write a review</p>
          <h3 className="mt-3 font-display text-4xl leading-tight text-white sm:text-5xl">
            {myReview ? "Your review is here." : "How was your trip with us?"}
          </h3>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-stone-300">
            {myReview
              ? "You can change your rating or comment at any time. Your update will show on this page."
              : "Tell other drivers about the car, the pickup and the service. It only takes a minute."}
          </p>
        </div>

        {user && (
          <div className="mt-8 flex items-center gap-3 border-t border-stone-800 pt-6">
            <Avatar user={user} size="md" />
            <div>
              <p className="text-sm font-medium text-white">{user.name}</p>
              <p className="text-xs text-stone-400">Posting as this account</p>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="m-3 rounded-xl bg-white p-6 sm:m-4 sm:p-8">
        <p className="text-[13px] font-medium text-stone-700">Your rating</p>
        <div className="mt-2 flex flex-wrap items-center gap-4">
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

        <label htmlFor="review-comment" className="mt-6 mb-1.5 block text-[13px] font-medium text-stone-700">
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
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 text-sm text-stone-500 transition hover:text-red-700"
            >
              <Trash2 className="size-4" />
              Delete review
            </button>
          ) : (
            <span className="text-xs text-stone-500">{user ? "Each account can write one review." : "Log in to post your review."}</span>
          )}

          <Button type="submit" size="lg" loading={saving}>
            {!user ? "Log in to write a review" : myReview ? "Update review" : "Post review"}
          </Button>
        </div>
      </form>
    </div>
  );
}
