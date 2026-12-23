import { useState } from "react";
import { helicopterDefaults, helicopterGallery, helicopterSteps } from "../data/helicopter.js";
import useServicePage from "../hooks/useServicePage.js";
import { rupees } from "../storefront/ConvoyPanel.jsx";
import WeddingForm from "../storefront/WeddingForm.jsx";
import { showDay, useTitle } from "../storefront/fleet.js";
import { CountTo, HeliSky, PhotoSwap } from "../storefront/scenes.jsx";
import { Flow, Terms } from "../storefront/ui.jsx";
import { imageUrl } from "../utils/image.js";

const FACTS = [["50%", "advance confirms your date"], ["7 to 14 days", "to get landing permissions, so book early"], ["Daylight", "flights only, sunrise to sunset"], ["30 × 30 m", "clear, flat landing area needed at the venue"]];
const PICS = [["heli-lawn", "62% 60%"], ["heli-ready", "40% 70%"], ["heli-cabin", "60% 50%"]];
const GALLERY = [
  { url: "/design/photos/heli-cabin.webp", alt: "Tan leather seats inside a private helicopter", text: "Leather cabin seats", at: "72% 50%" },
  { url: "/design/photos/heli-lawn.webp", alt: "Helicopter parked on a stone landing circle on a green lawn", text: "Lawn landing at the venue", at: "50% 62%" },
  { url: "/design/photos/heli-ready.webp", alt: "Dark helicopter on the tarmac with its rotor turning", text: "Ready for takeoff", at: "45% 70%" },
  { url: "/design/photos/heli-sky.webp", alt: "White and gold helicopter flying under scattered clouds", text: "In the air", at: "50% 40%" },
];
const word = (text = "") => text.replace(/\s*–\s*/g, " to ");
// The package text says how many can fly
const seatsOf = (p) => Math.min(4, Number(p.includes.join(" ").match(/up to (\d+) passengers/i)?.[1]) || 4);

// Helicopter for weddings: packages, extras, rules and photos come from Admin > Wedding services.
export default function Helicopter() {
  useTitle("Helicopter for weddings");
  const { packages, extras, conditions, rules, gallery } = useServicePage("helicopter", helicopterDefaults);
  const [id, setId] = useState(packages[0]?.id);
  const at = Math.max(0, packages.findIndex((p) => p.id === id)), pack = packages[at];
  if (!pack) return null;
  const [photo, spot] = PICS[at % 3], seats = seatsOf(pack);
  // Photos the admin chose win over the ones the page starts with
  const own = gallery?.length && JSON.stringify(gallery.map((g) => g.url)) !== JSON.stringify(helicopterGallery.map((g) => g.url));

  return (
    <>
      <section>
        <HeliSky flight={at % 3}><h1>Arrive from the sky on your big day</h1><p>A grand entry, a vidaai send-off or a scenic flight. We arrange the licensed operator, permissions and ground crew.</p></HeliSky>
        <div className="wrap"><div className="con-panel">
          <div className={`con-tabs${packages.length === 3 ? " three" : ""}`} role="group" aria-label="Choose a flight">{packages.map((p) => <button type="button" key={p.id} aria-pressed={p === pack} onClick={() => setId(p.id)}>{p.name}<span>{word(p.flight)}, {rupees(p.price)}</span></button>)}</div>
          <div className="con-body">
            <div className="con-info" aria-live="polite"><h3>{pack.name}</h3><p className="hint" style={{ marginTop: ".5rem" }}>{pack.note} {word(pack.flight)}.</p><p className="con-price"><CountTo value={pack.price} format={rupees} /> + GST</p><ul>{pack.includes.map((t) => <li key={t}>{t}</li>)}</ul><div className="row"><a className="btn big" href="#book">Book this flight</a><a className="btn big line" href="#rules">Conditions and rules</a></div></div>
            <PhotoSwap className="heli-photo" src={`/design/photos/${photo}.webp`} at={spot} />
          </div>
          <p className="con-note">Sample prices. The final price depends on the date, route and venue. 18% GST is extra.</p>
        </div></div>
      </section>
      {extras.length > 0 && <section className="wrap gap"><div className="head"><h2>Extras</h2></div><ul className="lines">{extras.map((x) => <li key={x.label}><b>{x.label}</b><span>{typeof x.price === "number" ? `${rupees(x.price)} ${x.unit || ""}` : x.price}</span></li>)}</ul></section>}
      <section className="wrap gap">
        <div className="head"><h2>Look inside and out</h2><p>The kind of aircraft we book. The exact one depends on the operator, date and city.</p></div>
        <div className="pics">{(own ? gallery : GALLERY).map((g) => <figure key={g.url}><img src={imageUrl(g.url, 1400)} alt={g.alt || ""} loading="lazy" style={{ objectPosition: g.at }} />{g.text && <figcaption>{g.text}</figcaption>}</figure>)}</div>
      </section>
      <section className="wrap gap"><div className="head"><h2>How it works</h2></div><Flow steps={helicopterSteps} /></section>
      <Terms facts={FACTS} conditions={conditions} rules={rules} note="Aviation rules and approvals change by state and airspace. The final rules come from the licensed operator and the authorities for your venue." />
      <WeddingForm
        packs={packages.map((p) => ({ id: p.id, name: p.name, lines: [word(p.flight), rupees(p.price)] }))} pack={pack.id} onPick={setId}
        count={{ label: "Passengers", start: "2", max: seats, error: `This flight takes 1 to ${seats} passengers` }}
        place={{ label: "Venue name", error: "Enter the venue name" }}
        noteLabel="Anything else? (optional)"
        topic="Helicopter wedding"
        side={(v) => ({
          title: pack.name, line: word(pack.flight), price: rupees(pack.price),
          rows: [["Advance (50%)", rupees(Math.round(pack.price / 2))], ["Date", v.date ? showDay(v.date) : "Not chosen"], ["Venue", v.place || "Not added"], ["Passengers", v.count || "–"]],
        })}
        message={(v) => ["Helicopter wedding enquiry", `Package: ${pack.name}`, `Date: ${v.date}`, `City: ${v.city.trim()}`, `Venue: ${v.place.trim()}`, `Passengers: ${+v.count}`, v.note.trim() && `Note: ${v.note.trim()}`]}
        doneText="We check the landing site and send a quote to your email."
      />
    </>
  );
}
