import { useEffect, useRef } from "react";
import { convoyDefaults, carCount, packagePrice } from "../data/convoy.js";
import useServicePage from "../hooks/useServicePage.js";
import { formatRupees } from "../utils/format.js";
import { CARS, calm, carImg } from "./engine.js";
import { carPhoto } from "./fleet.js";
import { ConvoyRoad, CountTo } from "./scenes.jsx";

export const rupees = (n) => formatRupees(n * 100);

// Driving order of the four packages the site starts with. Any other package is put in order by `mixed`.
const ORDER = {
  shahi: "scorpio fortuner scorpio",
  baraat: "thar thar scorpio fortuner scorpio scorpio fortuner scorpio",
  maharaja: "eclass fortuner velar bmw eclass fortuner",
  grand: "thar thar scorpio fortuner eclass scorpio fortuner scorpio thar scorpio fortuner eclass scorpio fortuner scorpio thar",
};
const tally = (list) => list.reduce((all, k) => ({ ...all, [k]: (all[k] || 0) + 1 }), {});
const cutout = (car) => (CARS[car.id] ? car.id : Object.keys(CARS).find((k) => CARS[k].row.includes((car.keyword || car.name).toLowerCase().replace(/[^a-z0-9]+/g, "-"))));

function mixed(groups) {
  const left = groups.map((g) => ({ ...g })), line = [];
  while (left.some((g) => g.n > 0)) for (const g of left) if (g.n-- > 0) line.push(g.key);
  return line;
}
function lineUp(pkg, cars) {
  const groups = Object.entries(pkg.cars).filter(([, n]) => n > 0).map(([id, n]) => ({ n, key: cutout(cars.find((c) => c.id === id) || { id, name: id }) })).filter((g) => g.key);
  const known = ORDER[pkg.id]?.split(" ");
  const want = groups.reduce((all, g) => ({ ...all, [g.key]: (all[g.key] || 0) + g.n }), {});
  const has = known && tally(known), same = has && Object.keys({ ...has, ...want }).every((k) => has[k] === want[k]);
  return same ? known : mixed(groups);
}

/* The packages, from the admin panel's Wedding services page, with everything the page shows worked out */
export function useConvoy() {
  const content = useServicePage("convoy", convoyDefaults);
  const packs = content.packages.map((p) => ({
    ...p,
    count: carCount(p),
    price: packagePrice(p, content).total,
    line: lineUp(p, content.cars),
    list: Object.entries(p.cars).filter(([, n]) => n > 0).map(([id, n]) => ({ n, car: content.cars.find((c) => c.id === id) || { id, name: id, price: 0 } })).sort((a, b) => b.car.price - a.car.price),
  }));
  return { content, packs };
}

/* The street, the package tabs and the chosen package. Used on the home page and the convoy page. */
export default function ConvoyPanel({ packs, pack, onPick, fleet = [], title, children }) {
  const stage = useRef(null), asked = useRef(false);
  // If the road has scrolled away, bring it back so the arrival is seen
  useEffect(() => {
    if (!asked.current) return;
    asked.current = false;
    const low = stage.current.getBoundingClientRect().bottom;
    if (low < innerHeight * 0.4) scrollBy({ top: low - innerHeight * 0.72, behavior: calm ? "auto" : "smooth" });
  }, [pack.id]);
  const photo = (car) => { const k = cutout(car); return k ? carImg(k) : carPhoto(fleet.find((c) => c.displayName.toLowerCase().includes((car.keyword || car.name).toLowerCase()))); };

  return (
    <>
      <ConvoyRoad cars={pack.line} stageRef={stage} title={title} />
      <div className="wrap">
        <div className="con-panel">
          <div className="con-tabs" role="group" aria-label="Choose a wedding package">
            {packs.map((p) => <button type="button" key={p.id} aria-pressed={p.id === pack.id} onClick={() => { asked.current = p.id !== pack.id; onPick(p.id); }}>{p.name}<span>{p.count} cars, {rupees(p.price)}</span></button>)}
          </div>
          <div className="con-body">
            <div className="con-info" aria-live="polite">
              <h3>{pack.name}</h3>
              <p id="packLine">{[pack.tag, `${pack.count} cars`].filter(Boolean).join(", ")}</p>
              <p className="con-price"><CountTo value={pack.price} format={rupees} /> per day</p>
              <ul>{pack.perks.map((t) => <li key={t} className={/not included/.test(t) ? "no" : undefined}>{t}</li>)}</ul>
              <div className="row">{children}</div>
            </div>
            <ul className="roster">
              {pack.list.map(({ car, n }, i) => <li key={pack.id + car.id} style={{ "--i": i }}><b>{n}×</b>{photo(car) && <img src={photo(car)} alt="" loading="lazy" decoding="async" />}<span>{car.name}</span></li>)}
            </ul>
          </div>
          <p className="con-note">Sample prices with drivers, flower decoration and fuel for 100 km per car. 18% GST is extra.</p>
        </div>
      </div>
    </>
  );
}
