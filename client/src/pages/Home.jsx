import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import FaqTeaser from "../components/home/FaqTeaser.jsx";
import Fleet from "../components/home/Fleet.jsx";
import Hero from "../components/home/Hero.jsx";
import Moods from "../components/home/Moods.jsx";
import PickupPoints from "../components/home/PickupPoints.jsx";
import Reviews from "../components/home/Reviews.jsx";
import SearchForm from "../components/home/SearchForm.jsx";
import ThreeSteps from "../components/home/ThreeSteps.jsx";
import TwoWays from "../components/home/TwoWays.jsx";
import ConvoyPanel, { useConvoy } from "../storefront/ConvoyPanel.jsx";
import NightCall from "../storefront/NightCall.jsx";
import { useFleet, useTitle } from "../storefront/fleet.js";

const FACTS = [
  ["No hidden charges", "Daily or per-km plans with a clear invoice."],
  ["Insured every trip", "Comprehensive cover is part of the price."],
  ["Inspected cars", "Cleaned and checked before every handover."],
  ["24/7 support", "Real people on call if anything goes wrong."],
];

function Convoy({ fleet }) {
  const { packs } = useConvoy();
  const [id, setId] = useState("baraat"), pack = packs.find((p) => p.id === id) || packs[0];
  if (!pack) return null;
  return (
    <section className="convoy" id="convoy">
      <div className="wrap head">
        <h2>Arrive like the whole street should know</h2>
        <p>Every car arrives together, with uniformed drivers and one booking. Pick a package and watch it pull up.</p>
      </div>
      <ConvoyPanel packs={packs} pack={pack} onPick={setId} fleet={fleet}>
        <Link className="btn big" to={`/convoy?package=${pack.id}`}>Plan this convoy</Link><Link className="btn big line" to="/helicopter">Or land by helicopter</Link>
      </ConvoyPanel>
    </section>
  );
}

// Public front page, built from the sections in components/home.
export default function Home() {
  const { user } = useAuth();
  const fleet = useFleet(), { cars, categories, locations, ready } = fleet;
  useTitle("Self-drive and chauffeur car rental");
  return (
    <>
      <Hero user={user} cars={cars} ready={ready} />
      <SearchForm locations={locations} />
      <Fleet {...fleet} cars={cars} categories={categories} />
      <ThreeSteps />
      <Moods cars={cars} />
      <TwoWays cars={cars} />
      <PickupPoints cars={cars} locations={locations} />
      <dl className="facts wrap">{FACTS.map(([dt, dd]) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}</dl>
      <Convoy fleet={cars} />
      <Reviews />
      <FaqTeaser />
      <NightCall />
    </>
  );
}
