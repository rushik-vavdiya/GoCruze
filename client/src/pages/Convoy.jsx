import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { convoySteps } from "../data/convoy.js";
import ConvoyPanel, { rupees, useConvoy } from "../storefront/ConvoyPanel.jsx";
import WeddingForm from "../storefront/WeddingForm.jsx";
import { carPhoto, carsOfType, plural, showDay, useFleet, useTitle } from "../storefront/fleet.js";
import { Flow, Terms } from "../storefront/ui.jsx";
import { clamp } from "../storefront/engine.js";

const FACTS = [["30%", "advance confirms your date"], ["100 km", "and 10 hours included per car, per day"], ["3 days", "before the wedding to pay the balance"], ["90%", "of the advance refunded if you cancel 7 or more days before"]];
const daysOf = (v) => clamp(Math.round(+v.count) || 1, 1, 5);

// Wedding convoy: packages and prices come from Admin > Wedding services.
export default function Convoy() {
  useTitle("Wedding convoy");
  const { content, packs } = useConvoy();
  const { cars, categories } = useFleet();
  const [params] = useSearchParams();
  const [id, setId] = useState(params.get("package") || "baraat");
  const pack = packs.find((p) => p.id === id) || packs.find((p) => p.featured) || packs[0];
  const bus = categories.find((c) => c.slug === "traveller"), van = bus && carsOfType(cars, bus)[0];
  if (!pack) return null;

  return (
    <>
      <section>
        <ConvoyPanel packs={packs} pack={pack} onPick={setId} fleet={cars} title={<><h1>A procession fit for royalty</h1><p>Fortuners, Scorpios, Thars and luxury cars arrive together, driven by uniformed chauffeurs. Pick a package and watch it pull up.</p></>}><a className="btn big" href="#book">Book this package</a><a className="btn big line" href="#rules">Conditions and rules</a></ConvoyPanel>
      </section>
      <section className="wrap gap"><div className="head"><h2>How it works</h2></div><Flow steps={convoySteps} /></section>
      <section className="wrap gap"><div className="banner"><div><h3>Need a bus or traveller for your guests?</h3><p>Force Travellers and mini buses come with a driver. Book them like any other car.</p><Link className="btn big" style={{ marginTop: "1.2rem" }} to={bus ? `/cars?category=${bus._id}` : "/cars?search=traveller"}>See travellers</Link></div><img src={van ? carPhoto(van) : "/design/fleet/force-traveller-17-seater.webp"} alt={van?.displayName || "Force Traveller"} width="900" height="600" loading="lazy" /></div></section>
      <Terms facts={FACTS} conditions={content.conditions} rules={content.rules} />
      <WeddingForm
        packs={packs.map((p) => ({ id: p.id, name: p.name, lines: [plural(p.count, "car"), `${rupees(p.price)} a day`] }))} pack={pack.id} onPick={setId}
        count={{ label: "Number of days (1 to 5)", start: "1", max: 5, error: "Between 1 and 5 days" }}
        place={{ label: "Pickup point", error: "Enter the pickup point" }}
        noteLabel="Route, timings or changes to the package (optional)"
        topic="Wedding convoy"
        side={(v) => ({
          title: pack.name, line: `${plural(pack.count, "car")}, ${plural(daysOf(v), "day")}`, price: rupees(pack.price * daysOf(v)),
          rows: [["Advance (30%)", rupees(Math.round(pack.price * daysOf(v) * 0.3))], ["Date", v.date ? showDay(v.date) : "Not chosen"], ["Pickup", v.place || "Not added"]],
        })}
        message={(v) => [
          "Wedding convoy booking",
          `Package: ${pack.name} (${pack.count} cars: ${pack.list.map(({ n, car }) => `${n} x ${car.name}`).join(", ")})`,
          `Date: ${v.date}, ${plural(daysOf(v), "day")}`, `City: ${v.city.trim()}`, `Pickup: ${v.place.trim()}`,
          `Price shown: ${rupees(pack.price * daysOf(v))} + GST`, v.note.trim() && `Note: ${v.note.trim()}`,
        ]}
        doneText="We confirm the cars and send a final quote by email."
      />
    </>
  );
}
