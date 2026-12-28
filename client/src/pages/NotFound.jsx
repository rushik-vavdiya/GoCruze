import { Link, useLocation } from "react-router-dom";
import { useTitle } from "../storefront/fleet.js";
import { DrawnScene, useScene } from "../storefront/scenes.jsx";
import { lostScene } from "../storefront/crash/lost.js";
import "../styles/notfound.css";

const FOUR = "M104 0H168V186H200V244H168V300H102V244H0V190ZM102 186V92L52 186Z";

// Light bulbs along the strokes of the four
const BULBS = [[135, 28], [135, 64], [135, 100], [135, 136], [135, 172], [135, 215], [135, 254], [135, 284], [174, 215], [96, 215], [58, 215], [22, 206], [38, 172], [56, 138], [74, 104], [92, 70], [109, 38]];
const Four = ({ id }) => (
  <span className="nf-four">
    <svg viewBox="0 0 212 300">
      <clipPath id={id}><path d={FOUR} clipRule="evenodd" /></clipPath>
      {[15, 12, 9, 6, 3].map((x) => <path key={x} className="side" d={FOUR} transform={`translate(${x})`} />)}
      <path className="face" d={FOUR} />
      <path className="edge" d={FOUR} clipPath={`url(#${id})`} />
      {BULBS.map(([x, y], i) => <circle key={i} className="bulb" cx={x} cy={y} r="6.5" />)}
    </svg>
    {/* The glow of the bulbs fades in over them in three groups, which the browser can do without repainting the four */}
    {[0, 1, 2].map((n) => (
      <svg key={n} className={`nf-glow b${n}`} viewBox="0 0 212 300" aria-hidden="true">
        {BULBS.map(([x, y], i) => i % 3 === n && <circle key={i} cx={x} cy={y} r="5.5" />)}
      </svg>
    ))}
  </span>
);

// The car's own wheel, drawn large: tread, lettering on the rubber, and its five twin-spoke alloy
const Tyre = () => (
  <svg viewBox="-100 -100 200 200">
    <defs>
      <path id="nf-ring" d="M0 74A74 74 0 1 1 .01 74" />
      <radialGradient id="nf-rubber"><stop offset=".6" stopColor="#1b1c21" /><stop offset=".84" stopColor="#2c2e36" /><stop offset="1" stopColor="#0d0e11" /></radialGradient>
      <linearGradient id="nf-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d9dde5" /><stop offset=".45" stopColor="#6d727e" /><stop offset="1" stopColor="#2a2d35" /></linearGradient>
      <linearGradient id="nf-alloy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8b919e" /><stop offset="1" stopColor="#3f434d" /></linearGradient>
    </defs>
    <circle className="tread" r="95" pathLength="180" />
    <circle r="93" fill="url(#nf-rubber)" />
    <circle className="groove" r="87" />
    <circle className="groove" r="66" />
    <text><textPath href="#nf-ring" textLength="456">GOCRUZE • WRONG TURN • GOCRUZE • WRONG TURN •</textPath></text>
    <circle r="62" fill="url(#nf-steel)" />
    <circle className="well" r="55" />
    <circle className="disc" r="40" />
    {[0, 72, 144, 216, 288].map((a) => (
      <g key={a} transform={`rotate(${a})`}>
        <path d="M-15 -12L-17 -55L-6 -56L-3 -16ZM15 -12L17 -55L6 -56L3 -16Z" fill="url(#nf-alloy)" stroke="#c3c8d2" strokeWidth=".8" />
      </g>
    ))}
    <circle r="55" className="lip" />
    <circle r="20" fill="url(#nf-alloy)" />
    {[36, 108, 180, 252, 324].map((a) => <circle key={a} className="bolt" r="2.8" cy="-14" transform={`rotate(${a})`} />)}
    <circle className="hub" r="8" />
  </svg>
);

const readable = (path) => { try { return decodeURI(path); } catch { return path; } };

export default function NotFound() {
  useTitle("Page not found");
  const { pathname } = useLocation();
  const [el, scene] = useScene(lostScene);
  return (
    <section className="ph nf" data-scene="thar" ref={el}>
      <DrawnScene />
      <div className="nf-sign">
        <Four id="nf-four-a" />
        <button type="button" className="nf-zero" aria-label="Spin the wheel" onClick={() => scene.current?.kick()}><span className="nf-tyre"><Tyre /></span></button>
        <Four id="nf-four-b" />
      </div>
      <div className="stage nf-stage" aria-hidden="true" />
      <div className="wrap copy">
        <h1>This page took a wrong turn</h1>
        <p className="lead">There is nothing at <b className="nf-path" title={readable(pathname)}>{readable(pathname)}</b> The link may be old, or the address has a typo.</p>
        <div className="row"><Link className="btn big" to="/">Back to home</Link><Link className="btn big line" to="/cars">Browse cars</Link></div>
        <nav className="nf-links" aria-label="Other pages"><Link to="/locations">Pickup locations</Link><Link to="/trips">Trips</Link><Link to="/faq">Questions</Link><Link to="/contact">Contact us</Link></nav>
      </div>
    </section>
  );
}
