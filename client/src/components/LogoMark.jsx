// The GoCruze icon: a car on an amber rounded square.
// Pure SVG, so it stays sharp at any size. `className` sets the size, e.g. "size-9".
export default function LogoMark({ className = "size-9" }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="Logo" xmlns="http://www.w3.org/2000/svg">
      <rect width="48" height="48" rx="12" fill="#fbbf24" />
      {/* speed lines */}
      <path d="M5 21h6M3 26h7" stroke="#1c1917" strokeWidth="2" strokeLinecap="round" opacity=".35" />
      {/* body */}
      <path
        fill="#1c1917"
        d="M11 31v-4.2c0-1.4.9-2.6 2.3-2.9l4.1-.9 3.6-5c.6-.8 1.5-1.2 2.5-1.2h7.3c1 0 1.9.4 2.5 1.2l3 4.1 3 .7c1.4.3 2.4 1.5 2.4 3v5.2c0 1-.8 1.8-1.8 1.8H12.8c-1 0-1.8-.8-1.8-1.8Z"
      />
      {/* windows */}
      <path fill="#fbbf24" d="M22 19.6c.2-.3.5-.4.8-.4H25v4.6h-6.3l3.3-4.2Zm5.3-.4h3.1c.3 0 .6.1.8.4l2.6 3.5c.2.3 0 .7-.4.7h-6.1v-4.6Z" />
      {/* wheels */}
      <circle cx="19" cy="32" r="4.2" fill="#1c1917" stroke="#fbbf24" strokeWidth="1.8" />
      <circle cx="35" cy="32" r="4.2" fill="#1c1917" stroke="#fbbf24" strokeWidth="1.8" />
      <circle cx="19" cy="32" r="1.3" fill="#fbbf24" />
      <circle cx="35" cy="32" r="1.3" fill="#fbbf24" />
    </svg>
  );
}
