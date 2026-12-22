import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import * as reviewApi from "../../api/review.api.js";
import { ratingSummary, reviews as sampleReviews } from "../../data/reviews.js";
import Avatar from "../Avatar.jsx";
import { ErrorState } from "../ui/EmptyState.jsx";
import SectionHeading from "./SectionHeading.jsx";
import StarRating from "./StarRating.jsx";
import WriteReview from "./WriteReview.jsx";
import { getErrorMessage } from "../../utils/errors.js";

function showDate(value) {
  return new Date(value).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

// Customer reviews in a sliding carousel, followed by the write-review form.
export default function Reviews() {
  const [result, setResult] = useState(null);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);

  const loadReviews = useCallback(() => {
    setLoading(true);
    reviewApi
      .getReviews({ limit: 12 })
      .then((data) => {
        setResult(data);
        setFailed(false);
      })
      .catch((err) => {
        setError(getErrorMessage(err));
        setFailed(true);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const useSamples = failed;
  const items = useSamples
    ? sampleReviews.map((review) => ({ ...review, userId: { name: review.name }, detail: `${review.city} · ${review.trip}` }))
    : (result?.items || []).map((review) => ({ ...review, detail: showDate(review.createdAt) }));

  const average = useSamples ? ratingSummary.average : result?.averageRating ?? 0;
  const total = useSamples ? ratingSummary.total : result?.publishedCount ?? 0;
  const pageCount = Math.max(1, Math.ceil(items.length / 3));
  const current = Math.min(page, pageCount - 1);

  return (
    <section className="mx-auto max-w-[1700px] px-5 py-14 sm:px-8 sm:py-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading eyebrow="Reviews" title="What our customers say" />
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <span className="font-display text-5xl text-stone-900">{average}</span>
            <div>
              <StarRating value={Math.round(average)} />
              <p className="mt-1 text-xs text-stone-500">{total.toLocaleString()} {total === 1 ? "review" : "reviews"}</p>
            </div>
          </div>
          {pageCount > 1 && (
            <div className="hidden gap-2 sm:flex">
              <button
                type="button"
                onClick={() => setPage((current - 1 + pageCount) % pageCount)}
                className="grid size-11 place-items-center rounded-full border border-stone-300 bg-white text-stone-700 transition hover:border-stone-900"
                aria-label="Previous reviews"
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setPage((current + 1) % pageCount)}
                className="grid size-11 place-items-center rounded-full border border-stone-300 bg-white text-stone-700 transition hover:border-stone-900"
                aria-label="Next reviews"
              >
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading reviews">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-52 animate-pulse rounded-2xl border border-stone-200 bg-stone-100" />
          ))}
        </div>
      ) : failed && items.length === 0 ? (
        <div className="mt-10">
          <ErrorState title="Could not load reviews" text={error} onRetry={loadReviews} />
        </div>
      ) : items.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
          <p className="text-sm font-medium text-stone-900">No reviews yet</p>
          <p className="mt-1 text-sm text-stone-500">Be the first to share your experience.</p>
        </div>
      ) : (
        <>
          <div className="mt-10 overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${current * 100}%)` }}
            >
              {Array.from({ length: pageCount }, (_, pageIndex) => (
                <div key={pageIndex} className="grid w-full shrink-0 gap-5 md:grid-cols-2 lg:grid-cols-3" aria-hidden={pageIndex !== current} inert={pageIndex !== current}>
                  {items.slice(pageIndex * 3, pageIndex * 3 + 3).map((review) => (
                    <figure key={review._id || review.id} className="flex flex-col rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                      <div className="flex items-center justify-between">
                        <StarRating value={review.rating} />
                        <Quote className="size-5 text-stone-200" aria-hidden="true" />
                      </div>
                      <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-stone-700">
                        “{review.comment || "Rated without a comment."}”
                      </blockquote>
                      <figcaption className="mt-5 flex items-center gap-3 border-t border-stone-100 pt-4">
                        <Avatar user={review.userId} size="sm" />
                        <span>
                          <span className="block text-sm font-medium text-stone-900">{review.userId?.name || "Customer"}</span>
                          <span className="block text-xs text-stone-500">{review.detail}</span>
                        </span>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {pageCount > 1 && (
            <div className="mt-6 flex items-center justify-center gap-3 sm:hidden">
              <button type="button" onClick={() => setPage((current - 1 + pageCount) % pageCount)} className="grid size-11 place-items-center rounded-full border border-stone-300 bg-white" aria-label="Previous reviews">
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <span className="text-sm text-stone-500">{current + 1} / {pageCount}</span>
              <button type="button" onClick={() => setPage((current + 1) % pageCount)} className="grid size-11 place-items-center rounded-full border border-stone-300 bg-white" aria-label="Next reviews">
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      )}

      <WriteReview onSaved={loadReviews} />
    </section>
  );
}
