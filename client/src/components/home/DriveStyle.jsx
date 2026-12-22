import { Link } from "react-router-dom";
import { ArrowUpRight, Check } from "lucide-react";
import { selfDriveImage, withDriverImage } from "../../data/images.js";
import SectionHeading from "./SectionHeading.jsx";

const styles = [
  {
    title: "Self drive",
    text: "Take the keys and set your own pace.",
    points: ["Pick up at a point near you", "Daily or per-km plans", "Fuel and tolls are yours"],
    image: selfDriveImage,
    alt: "Driver with a hand on the steering wheel at sunset",
    to: "/cars?drive=self",
    cta: "Browse self-drive cars",
  },
  {
    title: "With a driver",
    text: "Sit back while a trained driver does the road.",
    points: ["Verified, experienced drivers", "Great for airports and events", "Door-to-door pickup"],
    image: withDriverImage,
    alt: "A chauffeur in a suit opening the car door"
    ,position: "object-[75%_25%]",
    to: "/cars?drive=driver",
    cta: "Browse cars with driver",
  },
];

// Two big cards: choose how you want to travel.
export default function DriveStyle() {
  return (
    <section className="bg-stone-50 py-14 sm:py-20">
      <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
        <SectionHeading eyebrow="Your way" title="Drive yourself, or be driven" text="The same clean cars, two ways to travel. Switch any time you book." />
        <div className="mt-10 grid gap-5 lg:grid-cols-2 lg:gap-6">
          {styles.map((s) => (
            <Link
              key={s.title}
              to={s.to}
              className="group relative isolate flex min-h-[420px] flex-col justify-end overflow-hidden rounded-3xl bg-stone-900 p-6 text-white sm:min-h-[480px] sm:p-9"
            >
              <img src={s.image} alt={s.alt} loading="lazy" className={`absolute inset-0 -z-10 h-full w-full object-cover ${s.position || "object-center"} transition duration-700 group-hover:scale-105`} />
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950 via-stone-950/45 to-stone-950/5" />
              <span className="absolute top-5 right-5 grid size-11 place-items-center rounded-full bg-white/15 backdrop-blur transition group-hover:bg-amber-400 group-hover:text-stone-900 sm:top-7 sm:right-7">
                <ArrowUpRight className="size-5" aria-hidden="true" />
              </span>
              <h3 className="font-display text-4xl leading-tight sm:text-5xl">{s.title}</h3>
              <p className="mt-2 max-w-md text-[15px] text-stone-200">{s.text}</p>
              <ul className="mt-5 grid gap-2 text-sm text-stone-200 sm:grid-cols-2">
                {s.points.map((p) => (
                  <li key={p} className="flex items-center gap-2">
                    <Check className="size-4 shrink-0 text-amber-400" aria-hidden="true" /> {p}
                  </li>
                ))}
              </ul>
              <span className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 text-sm font-medium text-stone-900">
                {s.cta}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
