// The GoCruze stunt rider: an original character in a matte black suit, drawn mid-kick, feet towards the left.
// (0,0) is the middle of the body; the hand that holds the grapple line is at HAND.
export const HAND = [52, -48];

const n = (v) => +v.toFixed(1);
/* One muscle: from (x1,y1), half width r1, to (x2,y2), half width r2. a and b swell its two sides. */
function muscle(x1, y1, r1, x2, y2, r2, a = 0, b = a) {
  const len = Math.hypot(x2 - x1, y2 - y1), ux = -(y2 - y1) / len, uy = (x2 - x1) / len;
  const mx = x1 + (x2 - x1) * 0.4, my = y1 + (y2 - y1) * 0.4, mr = (r1 + r2) / 2;
  const at = (x, y, r) => `${n(x + ux * r)} ${n(y + uy * r)}`;
  return `M${at(x1, y1, r1)}Q${at(mx, my, mr + a * 2)} ${at(x2, y2, r2)}A${r2} ${r2} 0 0 0 ${at(x2, y2, -r2)}Q${at(mx, my, -mr - b * 2)} ${at(x1, y1, -r1)}A${r1} ${r1} 0 0 0 ${at(x1, y1, r1)}Z`;
}
const part = (d, fill = "url(#nf-suit)") => `<path d="${d}" fill="${fill}" stroke="#05060a" stroke-width=".7"/>`;
const shine = (d, o = 0.55, w = 1.3) => `<path d="${d}" fill="none" stroke="#8d99b3" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
const seam = (d, w = 1) => `<path d="${d}" fill="none" stroke="#04050a" stroke-width="${w}" stroke-linecap="round"/>`;

// A gloved fist around (x,y)
const fist = (x, y, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})">
  <path d="M-6 -4Q-6 -7 -2 -7L5 -6Q8 -4 7 0L6 5Q2 8 -3 6Q-7 3 -6 -4Z" fill="url(#nf-suit)" stroke="#05060a" stroke-width=".7"/>
  ${seam("M0 -6L0 5M3.5 -6L3.5 4", 0.7)}${shine("M-4 -5L4 -5", 0.5, 1)}</g>`;
// A combat boot with a ridged sole; the toe points down the page before it is turned
const boot = (x, y, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})">
  <path d="M5 -6L-6 -6Q-12 -5 -13 1L-14 10Q-13 14 -8 13L-6 6L5 6Z" fill="url(#nf-leather)" stroke="#05060a" stroke-width=".8"/>
  <path d="M-12 -4L-16 -3L-17 11L-13 14L-14 10L-13 1Z" fill="#050608"/>
  <path d="M-16 0h3M-16.4 4h3M-16.8 8h3" stroke="#4b505c" stroke-width="1"/>
  ${seam("M-4 -6L-5 6M0 -6L0 6")}${shine("M4 -5L-7 -4", 0.6, 1)}</g>`;

export const HERO_SVG = `<svg viewBox="-110 -80 220 160">
  <defs>
    <linearGradient id="nf-suit" gradientUnits="userSpaceOnUse" x1="0" y1="-40" x2="14" y2="40"><stop offset="0" stop-color="#525a6e"/><stop offset=".34" stop-color="#232733"/><stop offset=".7" stop-color="#10121a"/><stop offset="1" stop-color="#07080c"/></linearGradient>
    <linearGradient id="nf-far" gradientUnits="userSpaceOnUse" x1="0" y1="-20" x2="0" y2="45"><stop offset="0" stop-color="#1c1f29"/><stop offset="1" stop-color="#08090d"/></linearGradient>
    <linearGradient id="nf-leather" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3d47"/><stop offset="1" stop-color="#0a0b0f"/></linearGradient>
    <radialGradient id="nf-helm" cx=".62" cy=".25" r=".85"><stop offset="0" stop-color="#a9b2c4"/><stop offset=".18" stop-color="#3c4253"/><stop offset=".65" stop-color="#12141c"/><stop offset="1" stop-color="#050609"/></radialGradient>
    <linearGradient id="nf-visor" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe39a"/><stop offset=".35" stop-color="#d98a12"/><stop offset=".7" stop-color="#4a2604"/><stop offset="1" stop-color="#1a0d02"/></linearGradient>
  </defs>

  <!-- far leg, folded under -->
  ${part(muscle(-6, 6, 10.5, -36, 33, 6.5, 3, 1.5), "url(#nf-far)")}
  ${part(muscle(-36, 33, 6.8, -66, 22, 3.8, 3.5, 0.5), "url(#nf-far)")}
  ${boot(-70, 21, 112)}
  <!-- far arm, thrown back for balance -->
  ${part(muscle(34, -2, 8, 51, 20, 4.6, 2.5, 1), "url(#nf-far)")}
  ${part(muscle(51, 20, 5, 73, 26, 3, 2, 0.6), "url(#nf-far)")}
  ${fist(79, 27, 20)}

  <!-- near leg, driving the kick -->
  ${part(muscle(-6, -1, 11.5, -46, -3, 6.6, 3.5, 2.5))}
  ${part(muscle(-46, -3, 7, -86, 1, 4, 1, 4))}
  ${boot(-90, 1.5, 84)}
  ${shine("M-10 -12Q-26 -15 -42 -9")}${shine("M-50 -9Q-62 -9 -78 -3", 0.45)}
  ${seam("M-41 -9Q-37 -2 -43 4M-12 3Q-27 4 -40 1")}
  ${part("M-52 -11Q-45 -14 -40 -9L-41 -2Q-48 1 -53 -3Z", "url(#nf-leather)")}

  <!-- hips and torso: narrow waist, wide chest -->
  ${part("M-14 -8Q-4 -14 4 -11Q14 -13 22 -22Q34 -30 46 -23Q53 -15 50 -4Q47 6 36 11Q22 14 10 11Q0 15 -10 13Q-19 4 -14 -8Z")}
  ${shine("M-8 -11Q4 -10 12 -14Q24 -26 42 -24", 0.7, 1.6)}
  ${seam("M27 -20Q24 -8 31 3Q38 7 47 0", 1.2)}${seam("M6 -2L27 -4M10 -10Q13 -2 11 8M19 -12Q22 -3 20 10", 0.9)}
  ${part("M-9 -11Q-4 1 -7 13L-12 11Q-10 0 -15 -9Z", "url(#nf-leather)")}
  <rect x="-10.5" y="-2" width="4.5" height="6" rx="1" fill="#c99419"/>
  <path d="M41 -22L14 10" stroke="#05060a" stroke-width="4.5" fill="none"/>
  <path d="M41 -22L14 10" stroke="#3b404d" stroke-width="1.2" fill="none"/>
  <path d="M46 -18Q49 -8 46 2M2 9Q14 11 28 8" stroke="#ffb900" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".9"/>

  <!-- neck and helmet -->
  ${part(muscle(45, -17, 8, 56, -22, 6, 1))}
  <path d="M55 -28Q56 -40 68 -40Q80 -39 81 -26Q81 -16 74 -12L63 -13Q55 -18 55 -28Z" fill="url(#nf-helm)" stroke="#05060a" stroke-width=".8"/>
  <path d="M56 -29Q61 -32 70 -30L75 -22Q68 -18 58 -20Q55 -24 56 -29Z" fill="url(#nf-visor)" stroke="#05060a" stroke-width=".8"/>
  ${shine("M63 -37Q74 -38 78 -29", 0.9, 1.6)}${seam("M59 -18L70 -15M72 -20L80 -21")}

  <!-- near arm, hauling on the line -->
  ${part(muscle(37, -19, 10, 47, -34, 5.2, 2.5, 3))}
  ${part(muscle(47, -34, 5.6, 52, -46, 3.2, 2, 1))}
  ${shine("M31 -25Q37 -33 43 -36")}${seam("M43 -31Q48 -29 52 -33M31 -17Q37 -12 45 -18")}
  ${fist(52.5, -49, -68)}
</svg>`;
