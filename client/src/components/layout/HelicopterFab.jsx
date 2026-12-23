import { Link, useLocation } from "react-router-dom";

// Sticky bottom-left helicopter (real photo cut-out) that hovers with a spinning rotor blur; click opens the helicopter page.
// Photo: "Zepper-BK 117-C2-(EC145)" from Wikimedia Commons, CC BY-SA 3.0 (see /helicopter credit).
export default function HelicopterFab() {
  const { pathname } = useLocation();
  if (pathname.startsWith("/helicopter")) return null;

  const onCarPage = pathname.startsWith("/cars/");

  return (
    <Link
      to="/helicopter"
      aria-label="Book a helicopter"
      className={`heli-fab group fixed left-2 z-40 print:hidden sm:left-5 lg:bottom-5 ${onCarPage ? "bottom-24" : "bottom-4"}`}
    >
      <style>{`
        @keyframes heli-hover { 0%,100% { transform: translate(0,0) rotate(-1deg); } 30% { transform: translate(4px,-7px) rotate(.4deg); } 60% { transform: translate(0,-12px) rotate(1.2deg); } 85% { transform: translate(-3px,-5px) rotate(-.3deg); } }
        @keyframes heli-blade { 0%,100% { transform: scaleX(1); } 50% { transform: scaleX(.55); } }
        @keyframes heli-shadow { 0%,100% { transform: scaleX(1); opacity:.35; } 50% { transform: scaleX(.8); opacity:.2; } }
        .heli-fab .heli-fly { animation: heli-hover 5s ease-in-out infinite; transform-origin: 55% 60%; }
        .heli-fab .heli-blades { transform-origin: 585px 135px; animation: heli-blade .12s linear infinite; }
        .heli-fab .heli-shadow { animation: heli-shadow 5s ease-in-out infinite; }
        .heli-fab:hover .heli-fly img { filter: drop-shadow(0 14px 14px rgba(0,0,0,.45)) saturate(1.1); }
        @media (prefers-reduced-motion: reduce) { .heli-fab * { animation: none !important; } }
      `}</style>

      <span className="relative block w-[150px] transition-transform duration-300 group-hover:scale-110 sm:w-[210px]">
        <span className="heli-shadow absolute -bottom-3 left-[18%] h-3 w-[62%] rounded-[50%] bg-black blur-md" aria-hidden="true" />
        <span className="heli-fly relative block">
          <img
            src="/helicopter-fab.webp"
            alt=""
            width="700"
            height="308"
            decoding="async"
            className="block w-full select-none drop-shadow-[0_10px_10px_rgba(0,0,0,.45)] transition"
            draggable="false"
          />
          {/* spinning main rotor drawn over the photo */}
          <svg viewBox="0 0 1189 524" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <defs>
              <radialGradient id="hf-rotor" cx=".5" cy=".5" r=".5">
                <stop offset="0" stopColor="#d6d3d1" stopOpacity=".55" />
                <stop offset=".8" stopColor="#a8a29e" stopOpacity=".28" />
                <stop offset="1" stopColor="#a8a29e" stopOpacity="0" />
              </radialGradient>
            </defs>
            <g transform="rotate(-4 585 135)">
              <ellipse cx="585" cy="135" rx="575" ry="34" fill="url(#hf-rotor)" />
              <g className="heli-blades">
                <path d="M585 135 L20 118 L20 130 Z" fill="#1c1917" opacity=".75" />
                <path d="M585 135 L1150 152 L1150 140 Z" fill="#1c1917" opacity=".75" />
              </g>
            </g>
          </svg>
        </span>
        <span className="pointer-events-none absolute -top-2 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-full bg-stone-900/90 px-3 py-1 text-[11px] font-semibold tracking-wide text-white opacity-0 shadow-lg backdrop-blur transition group-hover:-translate-y-4 group-hover:opacity-100 sm:block">
          Book a Helicopter
        </span>
      </span>
    </Link>
  );
}
