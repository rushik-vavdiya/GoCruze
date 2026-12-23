import { useRef, useState } from "react";
import { CONTACT } from "../../config/app.js";
import { faqs } from "../../data/faqs.js";
import { TEL } from "../../storefront/fleet.js";
import { PhotoSwap } from "../../storefront/scenes.jsx";

/* the questions from data/faqs.js that are shown here, each with its picture */
const PICTURES = [
  ["How do I book a car?", "ask-book", "50% 60%"],
  ["What documents do I need?", "ask-documents", "50% 40%"],
  ["Can I book a car with a driver?", "be-driven", "20% 40%"],
  ["How does pricing work?", "ask-price", "50% 30%"],
  ["Is there a security deposit?", "ask-deposit", "50% 40%"],
];
const every = faqs.flatMap((g) => g.items);
const ASK = PICTURES.map(([q, photo, at]) => ({ ...every.find((x) => x.q === q), photo, at })).filter((x) => x.a);

// The picture answers the question
export default function FaqTeaser() {
  const [on, setOn] = useState(0), first = useRef(true), { q, a, photo, at } = ASK[on];
  const pick = (i) => { first.current = false; setOn(i); };
  return (
    <section className="faq wrap" id="faq">
      <div className="head">
        <h2>Good to know before you book</h2>
        <div className="ask-help"><p>Still have a question? We’re here every day, 7 am to 10 pm.</p><p><a href={TEL}>{CONTACT.phone}</a><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p></div>
      </div>
      <div className="ask">
        {ASK.map((x, i) => <button type="button" key={x.q} aria-controls="askCard" aria-expanded={i === on} style={{ order: i * 2 }} onClick={() => pick(i)}>{x.q}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-7-7 7 7-7 7" /></svg></button>)}
        <div className="ask-stage" style={{ order: on * 2 + 1 }}>
          <PhotoSwap className="ask-pics" src={`/design/photos/${photo}.webp`} next="in" vars={{ "--at": at, "--cy": `${(on + 0.5) * 20}%` }} />
          <div className={`ask-card${first.current ? "" : " up"}`} id="askCard" role="region" aria-live="polite" key={on}><h3>{q}</h3><p>{a}</p></div>
        </div>
      </div>
    </section>
  );
}
