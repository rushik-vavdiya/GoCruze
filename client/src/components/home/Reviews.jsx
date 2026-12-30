import { useCallback, useEffect, useState } from "react";
import * as reviewApi from "../../api/review.api.js";
import { run } from "../../storefront/engine.js";
import { useScene } from "../../storefront/scenes.jsx";
import WriteReview from "./WriteReview.jsx";

/* photo, what it shows, crop, words in a review that match it */
const SLOTS = [
  ["review-creta", "Hyundai Creta", "50% 62%", /creta/i],
  ["review-thar", "Mahindra Thar", "50% 62%", /thar/i],
  ["review-innova", "Toyota Innova", "50% 62%", /innova/i],
  ["be-driven", "With a driver", "20% 50%", /driver was|chauffeur/i],
  ["review-nexon", "Tata Nexon", "50% 62%", /nexon/i],
];

// Real reviews, each with a photo of the car it talks about: the newest good one that fits the panel.
function choose(items) {
  const good = items.filter((r) => r.rating >= 4 && r.comment && r.comment.length >= 40 && r.comment.length <= 170);
  return SLOTS.map(([photo, car, at, words]) => ({ photo, car, at, review: good.find((r) => words.test(r.comment)) })).filter((s) => s.review);
}

export default function Reviews() {
  const [data, setData] = useState(null);
  const [on, setOn] = useState(0);
  const [mine, setMine] = useState(false); // the visitor picked one, so the panels stop turning by themselves
  const [el] = useScene((root) => ({ stop: run(root) }), true);
  const load = useCallback(() => { reviewApi.getReviews({ limit: 100 }).then(setData).catch(() => setData({ items: [] })); }, []);
  useEffect(load, [load]);

  const shots = choose(data?.items || []);
  return (
    <section className="reviews wrap" id="reviews" style={data && !shots.length && !data.publishedCount ? { display: "none" } : undefined}>
      <div className="head">
        <h2>{data?.publishedCount ? `Rated ${data.averageRating} by ${data.publishedCount.toLocaleString("en-IN")} customer${data.publishedCount === 1 ? "" : "s"}` : "What our customers say"}</h2>
        <WriteReview onSaved={load} />
      </div>
      <div className={`shots${mine ? " mine" : ""}`} ref={el}>
        {shots.map(({ photo, car, at, review }, i) => {
          const who = review.userId?.name || "GoCruze customer";
          return (
            <article className={`shot${i === on ? " on" : ""}`} key={photo} style={{ "--at": at }}>
              <img src={`/design/photos/${photo}.webp`} alt="" loading="lazy" decoding="async" />
              <figure className="said"><blockquote>{review.comment}</blockquote><figcaption>{who}, {car}</figcaption></figure>
              <button type="button" aria-label={`Review by ${who}, ${car}`} aria-expanded={i === on} onClick={() => { setMine(true); setOn(i); }}><span>{car}</span></button>
              <i className="bar-fill" onAnimationEnd={() => setOn((n) => (n + 1) % shots.length)} />
            </article>
          );
        })}
      </div>
    </section>
  );
}
