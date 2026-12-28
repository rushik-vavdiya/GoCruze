import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CONTACT } from "../config/app.js";
import { faqs } from "../data/faqs.js";
import { TEL, useTitle } from "../storefront/fleet.js";
import { PageHero, PhotoSwap } from "../storefront/scenes.jsx";
import { Pick, SearchBox } from "../storefront/ui.jsx";
import { photo as photoUrl } from "../storefront/photos.js";

const PICTURE = { Booking: "ask-book", "Pricing & payment": "ask-price", "On the trip": "drive-self", "Trips & weddings": "heli-lawn", "Driving with us": "be-driven" };
const nameOf = (group) => group.replace(" & ", " and ");

export default function Faq() {
  useTitle("Questions and answers");
  const [group, setGroup] = useState("");
  const [text, setText] = useState("");
  const [opened, setOpened] = useState("");
  const answers = useRef(null), words = text.toLowerCase().trim();
  const list = faqs.filter((g) => !group || g.group === group).map((g) => ({ ...g, items: g.items.filter((x) => !words || `${x.q} ${x.a}`.toLowerCase().includes(words)) })).filter((g) => g.items.length);
  const shown = list.some((g) => g.group === opened) ? opened : list[0]?.group;

  return (
    <>
      <PageHero car="nexon" scene="nexon">
        <h1>Questions, answered</h1>
        <p className="lead">Everything about booking, pricing and driving with us.</p>
        <SearchBox value={text} onChange={setText} onSubmit={() => answers.current.scrollIntoView()} placeholder="Search for a question" label="Search questions" />
      </PageHero>
      <section className="wrap end" id="answers" ref={answers} style={{ paddingTop: "2.6rem" }}>
        <Pick label="Filter by topic" value={group} onChange={setGroup} options={[["", "All topics"], ...faqs.map((g) => [g.group, nameOf(g.group)])]} />
        <div className="qa">
          <div id="qa" aria-live="polite" key={`${group}|${words}`}>
            {list.map((g, i) => <section key={g.group}><h2>{nameOf(g.group)}</h2>{g.items.map((x, k) => <Question key={x.q} {...x} start={!i && !k} onOpen={() => setOpened(g.group)} />)}</section>)}
            {!list.length && <div className="none"><h2>No matching questions</h2><p>Try different words, or ask our team directly on <a href={TEL}>{CONTACT.phone}</a>.</p></div>}
          </div>
          <aside className="qa-side">
            <PhotoSwap className="pic" src={photoUrl(PICTURE[shown] || "ask-book", "")} next="in" />
            <div className="txt"><h3>Still stuck? Ask our team</h3><p style={{ margin: ".6rem 0" }}>We usually reply within a few hours.</p><a href={TEL}>{CONTACT.phone}</a><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a><Link className="btn big" to="/contact">Contact us</Link></div>
          </aside>
        </div>
      </section>
    </>
  );
}

// Only one answer is open at a time: the browser does that for <details> with the same name
function Question({ q, a, start, onOpen }) {
  const [first] = useState(start);
  return <details className="fold" name="faq" open={first} onToggle={(e) => e.currentTarget.open && onOpen()}><summary>{q}</summary><p>{a}</p></details>;
}
