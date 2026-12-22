import { Link } from "react-router-dom";
import { APP_NAME } from "../config/app.js";

// Wordmark: the "o" in GoCruze is a wheel.
// Built for the name "GoCruze". For another name it falls back to plain text.
// `light` is for dark backgrounds (footer, dark menus).
export default function Logo({ className = "", light = false }) {
  const ink = light ? "text-white" : "text-stone-900";
  const isGoCruze = APP_NAME === "GoCruze";

  return (
    <Link
      to="/"
      aria-label={`${APP_NAME} home`}
      className={`group inline-flex min-h-11 flex-col justify-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 ${className}`}
    >
      {isGoCruze ? (
        <>
          <span className={`inline-flex items-center font-display text-[34px] leading-none tracking-tight ${ink}`} aria-hidden="true">
            G
            <svg viewBox="0 0 32 32" className="mx-[1px] size-[0.82em] translate-y-[0.03em]" fill="none">
              <defs>
                <linearGradient id="gc-rim" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fcd34d" />
                  <stop offset="1" stopColor="#d97706" />
                </linearGradient>
              </defs>
              <g className="origin-center transition-transform duration-700 ease-out group-hover:rotate-[360deg]" style={{ transformBox: "fill-box" }}>
                <circle cx="16" cy="16" r="13" stroke="url(#gc-rim)" strokeWidth="5" />
                <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M16 7.5v5M16 19.5v5M7.5 16h5M19.5 16h5" />
                  <path d="M10 10l3.4 3.4M18.6 18.6L22 22M22 10l-3.4 3.4M13.4 18.6L10 22" opacity=".55" />
                </g>
                <circle cx="16" cy="16" r="2.6" fill="currentColor" />
              </g>
            </svg>
            Cruze
          </span>
        </>
      ) : (
        <span className={`font-display text-[28px] leading-none tracking-tight ${ink}`}>{APP_NAME}</span>
      )}
    </Link>
  );
}
