import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as wishlistApi from "../api/wishlist.api.js";
import { useWishlist } from "../context/WishlistContext.js";
import AccountTop from "../storefront/account.jsx";
import { useTitle } from "../storefront/fleet.js";
import { CarHolders, CarTile, LoadError, Notice } from "../storefront/ui.jsx";
import { getErrorMessage } from "../utils/errors.js";

// Cars saved with the heart. Taking a heart away removes the car from the page at once.
export default function SavedCars() {
  useTitle("Saved cars");
  const { ids } = useWishlist();
  const [cars, setCars] = useState(null);
  const [gone, setGone] = useState([]);
  const [error, setError] = useState("");
  const load = useCallback(() => { setError(""); wishlistApi.getWishlist().then((r) => setCars(r.items)).catch((err) => setError(getErrorMessage(err))); }, []);
  useEffect(() => { load(); }, [load]);

  // The hearts load a moment later than the cars, so a car only leaves once its heart was on and is off again
  const [seen, setSeen] = useState([]);
  useEffect(() => {
    setSeen((s) => [...new Set([...s, ...ids])]);
    setGone(seen.filter((id) => !ids.includes(id)));
  }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = (cars || []).filter((c) => !gone.includes(c._id));

  return (
    <>
      <AccountTop car="thar" scene="thar" title="Your favourites" text="Cars you saved with the heart button." />
      <section className="wrap end">
        {error ? <LoadError title="Could not load your saved cars" text={error} retry={load} /> : <div className="car-grid">{!cars ? <CarHolders count={4} /> : shown.map((c) => <CarTile key={c._id} car={c} />)}{cars && !shown.length && <Notice title="No saved cars yet" text="Tap the heart on a car to keep it here."><Link className="btn big" to="/cars">Browse cars</Link></Notice>}</div>}
      </section>
    </>
  );
}
