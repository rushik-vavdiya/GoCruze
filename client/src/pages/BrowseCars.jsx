import { useEffect, useRef, useState } from "react";
import Pager from "../storefront/Pager.jsx";
import { useSearchParams } from "react-router-dom";
import { capitalize, filterCars, filterKeys, fuels, seatOptions, sortOptions, transmissions } from "../components/cars/filterOptions.js";
import { sortTypes } from "../components/home/Fleet.jsx";
import { CONTACT } from "../config/app.js";
import { TEL, plural, showDay, useFleet, useTitle } from "../storefront/fleet.js";
import { PageHero } from "../storefront/scenes.jsx";
import { CarHolders, CarTile, LoadError, Notice, Pick, SearchBox } from "../storefront/ui.jsx";

const ON_PAGE = 9;

// The car on the road at the top follows the chosen type
const HERO = { suv: "fortuner", luxury: "velar", hatchback: "swift" };

// Every car, with filters kept in the address so a filtered list can be shared.
export default function BrowseCars() {
  useTitle("Cars on rent");
  const { cars, categories, locations, ready, error, reload } = useFleet();
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get("search") || "");
  const [wide] = useState(() => innerWidth > 1240);
  const list = useRef(null), car = useRef("fortuner");

  const filters = Object.fromEntries(filterKeys.map((k) => [k, params.get(k) || ""]));
  const sort = params.get("sort") || "newest", from = params.get("from") || "", to = params.get("to") || "";
  const change = (changes) => setParams((old) => {
    const next = new URLSearchParams(old);
    if (!("page" in changes)) next.delete("page"); // another filter starts at page 1 again
    for (const [k, v] of Object.entries(changes)) v ? next.set(k, v) : next.delete(k);
    return next;
  }, { replace: true, preventScrollReset: true });
  const wipe = () => { setText(""); change(Object.fromEntries(filterKeys.map((k) => [k, ""]))); };

  // The address follows the search box shortly after typing stops, and the box follows the address
  useEffect(() => { setText((t) => (t.trim() === filters.search ? t : filters.search)); }, [filters.search]);
  useEffect(() => {
    if (text.trim() === filters.search) return;
    const wait = setTimeout(() => change({ search: text.trim() }), 250);
    return () => clearTimeout(wait);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  const found = filterCars(cars, filters, sort);
  const pages = Math.max(1, Math.ceil(found.length / ON_PAGE)), page = Math.min(pages, Math.max(1, Number.parseInt(params.get("page"), 10) || 1));
  const shown = found.slice((page - 1) * ON_PAGE, page * ON_PAGE);
  const nameOf = (items, id, other) => items.find((x) => x._id === id)?.name || other;
  const label = {
    search: (v) => `“${v}”`,
    category: (v) => nameOf(categories, v, "Type"),
    location: (v) => nameOf(locations, v, "Location"),
    fuel: capitalize,
    transmission: capitalize,
    seats: (v) => `${v} or more seats`,
    drive: (v) => (v === "driver" ? "With driver" : "Self drive"),
  };
  const query = new URLSearchParams(Object.entries({ drive: filters.drive, from, to }).filter(([, v]) => v)).toString();
  car.current = HERO[categories.find((c) => c._id === filters.category)?.slug] || car.current;

  const choose = (name, title, any, options) => (
    <label className="field"><span>{title}</span><select name={name} value={filters[name]} onChange={(e) => change({ [name]: e.target.value })}><option value="">{any}</option>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
  );

  return (
    <>
      <PageHero car={car.current} scene="mini">
        <h1>Find the car for your next trip</h1>
        <p className="lead">Self-drive or with a driver. Compare prices and book the car that fits.</p>
        <SearchBox value={text} onChange={setText} onSubmit={() => { change({ search: text.trim() }); list.current.scrollIntoView(); }} placeholder="Car, brand or city" label="Search cars" />
        <Pick label="Type of car" style={{ marginTop: "1.2rem", maxWidth: 640 }} value={filters.category} onChange={(v) => change({ category: v })} options={[["", "All cars"], ...sortTypes(categories).map((c) => [c._id, c.name])]} />
      </PageHero>
      <section className="wrap browse end" id="list" ref={list}>
        <details className="sift" open={wide}>
          <summary>Filters</summary>
          <form id="sift" onSubmit={(e) => e.preventDefault()}>
            <Pick className="f-drive" label="How do you want to travel?" value={filters.drive} onChange={(v) => change({ drive: v })} options={[["", "Any"], ["self", "Self drive"], ["driver", "Driver"]]} />
            {choose("location", "Pickup location", "All locations", locations.map((l) => [l._id, l.name]))}
            {choose("fuel", "Fuel", "All fuels", fuels.map((v) => [v, capitalize(v)]))}
            {choose("transmission", "Gearbox", "Any gearbox", transmissions.map((v) => [v, capitalize(v)]))}
            {choose("seats", "Seats", "Any number", seatOptions.map((o) => [o.value, o.label]))}
          </form>
        </details>
        <div>
          <div className="bar2">
            <div>
              <p id="count" aria-live="polite">{ready ? `${plural(found.length, "car")} ready for you` : "Loading cars…"}</p>
              {from && <span className="hint" id="dates">For {showDay(from)}{to && ` to ${showDay(to)}`} <button type="button" className="linkish" onClick={() => change({ from: "", to: "" })}>Clear dates</button></span>}
            </div>
            <select id="sort" aria-label="Sort cars" value={sort} onChange={(e) => change({ sort: e.target.value === "newest" ? "" : e.target.value })}>{sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          </div>
          <div className="chips" id="chips" aria-label="Active filters">
            {filterKeys.filter((k) => filters[k]).map((k) => <button type="button" key={k} aria-label={`Remove filter ${label[k](filters[k])}`} onClick={() => { if (k === "search") setText(""); change({ [k]: "" }); }}>{label[k](filters[k])}</button>)}
          </div>
          {error ? <LoadError title="Could not load the cars" text={error} retry={reload} /> : (
            <div className="car-grid" id="grid">
              {!ready ? <CarHolders count={ON_PAGE} /> : shown.map((c) => <CarTile key={c._id} car={c} drive={filters.drive} query={query} />)}
              {ready && !found.length && <Notice title="No cars match these filters" text={<>Remove a filter, or call us on <a href={TEL}>{CONTACT.phone}</a> and we’ll find one for you.</>}><button type="button" className="btn big" onClick={wipe}>Clear all filters</button></Notice>}
            </div>
          )}
          {ready && !error && <Pager page={page} pages={pages} text={`Cars ${(page - 1) * ON_PAGE + 1} to ${Math.min(page * ON_PAGE, found.length)} of ${found.length}`} onChange={(n) => { change({ page: n > 1 ? String(n) : "" }); list.current.scrollIntoView(); }} />}
        </div>
      </section>
    </>
  );
}
