import { Link } from "react-router-dom";
import { useTitle } from "../storefront/fleet.js";
import { PageHero } from "../storefront/scenes.jsx";

export default function NotFound() {
  useTitle("Page not found");
  return (
    <PageHero className="lost" car="bmw" scene="bmw">
      <h1>This page took a wrong turn</h1>
      <p className="lead">The link may be old, or the address has a typo.</p>
      <div className="row"><Link className="btn big" to="/">Back to home</Link><Link className="btn big line" to="/cars">Browse cars</Link></div>
    </PageHero>
  );
}
