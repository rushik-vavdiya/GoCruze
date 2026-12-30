import { tripScene } from "../../storefront/scenes.js";
import { useScene } from "../../storefront/scenes.jsx";
import { cover, photo, screenSize } from "../../storefront/photos.js";

const WORLDS = [["drive-coast", "50% 26%"], ["drive-hills", "50% 70%"], ["india-gate", "50% 88%"]];
const { w, h } = screenSize, phone = innerWidth <= 600;
const world = (f) => photo(f, "?v=2", phone ? cover(f, w * 1.36, Math.min((h - 128) * 0.56, w * 1.12)) : cover(f, w * 1.18, (h - 150) * 1.04));
const STEPS = [
  ["Choose your car", "Filter by city, dates, seats and fuel. Prices show up front."],
  ["Book in minutes", "Send your licence and ID with the booking. We check them and confirm online."],
  ["Pick up and go", "We bring the car to you, or a driver picks you up."],
];

// Scrolling drives a car across the page and through three real places.
export default function ThreeSteps() {
  const [el] = useScene(tripScene, true);
  return (
    <section className="trip" ref={el}>
      <div className="trip-pin">
        <div className="worlds" aria-hidden="true">{WORLDS.map(([f, at]) => <i key={f} style={{ backgroundImage: `url(${world(f)})`, backgroundPosition: at }} />)}</div>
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
