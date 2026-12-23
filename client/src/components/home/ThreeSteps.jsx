import { tripScene } from "../../storefront/scenes.js";
import { useScene } from "../../storefront/scenes.jsx";

const WORLDS = [["drive-coast", "50% 26%"], ["drive-hills", "50% 70%"], ["india-gate", "50% 88%"]];
const STEPS = [
  ["Choose your car", "Filter by city, dates, seats and fuel. Prices show up front."],
  ["Book in minutes", "Verify your documents once and confirm online. No paperwork at pickup."],
  ["Pick up and go", "Collect the keys at your location or have a driver meet you."],
];

// Scrolling drives a car across the page and through three real places.
export default function ThreeSteps() {
  const [el] = useScene(tripScene);
  return (
    <section className="trip" ref={el}>
      <div className="trip-pin">
        <div className="worlds" aria-hidden="true">{WORLDS.map(([f, at]) => <i key={f} style={{ backgroundImage: `url(/design/photos/${f}.webp?v=2)`, backgroundPosition: at }} />)}</div>
        <div className="wrap trip-copy">
          <h2>On the road in three steps</h2>
          <div className="route" aria-hidden="true"><i /></div>
          <ol id="steps">{STEPS.map(([title, text], i) => <li key={title} className={i ? "" : "on"}><h3>{title}</h3><p>{text}</p></li>)}</ol>
        </div>
        <div className="road" aria-hidden="true"><div className="lane" /></div>
        <div className="trip-car" aria-hidden="true" />
      </div>
    </section>
  );
}
