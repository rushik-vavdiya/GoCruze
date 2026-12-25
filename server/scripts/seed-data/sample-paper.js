function esc(s) {
  return String(s).replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
const font = 'font-family="Arial, Helvetica, sans-serif"';

export function samplePaper({ title, name, rows, skin, shirt }) {
  const lines = rows
    .map(
      ([label, value], i) =>
        `<text x="520" y="${392 + i * 92}" ${font} font-size="24" fill="#6b655c">${esc(label)}</text><text x="520" y="${428 + i * 92}" ${font} font-size="34" font-weight="700" fill="#1c1a17">${esc(value)}</text>`
    )
    .join("");
  const marks = [
    [330, 300],
    [1010, 190],
    [150, 780],
    [830, 860],
  ]
    .map(
      ([x, y]) =>
        `<text x="${x}" y="${y}" transform="rotate(-24 ${x} ${y})" ${font} font-size="44" font-weight="700" fill="#c3261a" fill-opacity=".16">SAMPLE</text>`
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1000" viewBox="0 0 1400 1000">
<rect width="1400" height="1000" fill="#eceae6"/><rect x="50" y="50" width="1300" height="900" rx="36" fill="#fff"/>
<path d="M50 230V86a36 36 0 0 1 36-36h1228a36 36 0 0 1 36 36v144z" fill="#ffb800"/>
<text x="110" y="135" ${font} font-size="54" font-weight="700" fill="#1c1a17">${esc(title)}</text>
<text x="110" y="185" ${font} font-size="28" fill="#1c1a17">GoCruze test paper. Not a real document.</text>
<rect x="110" y="290" width="340" height="420" rx="24" fill="#f3f1ed"/>
<clipPath id="p"><rect x="110" y="290" width="340" height="420" rx="24"/></clipPath>
<g clip-path="url(#p)"><path d="M150 720c0-110 60-160 130-160s130 50 130 160z" fill="${shirt}"/><rect x="250" y="510" width="60" height="80" rx="26" fill="${skin}"/><circle cx="280" cy="450" r="82" fill="${skin}"/><path d="M196 446c-6-70 34-108 86-108s90 38 82 108c-22-34-50-46-84-46s-62 12-84 46z" fill="#2b2622"/><circle cx="252" cy="458" r="7" fill="#2b2622"/><circle cx="308" cy="458" r="7" fill="#2b2622"/><path d="M256 492q24 20 48 0" fill="none" stroke="#2b2622" stroke-width="6" stroke-linecap="round"/></g>
<text x="280" y="755" ${font} font-size="24" fill="#6b655c" text-anchor="middle">Drawn picture</text>
<text x="520" y="325" ${font} font-size="50" font-weight="700" fill="#1c1a17">${esc(name)}</text>${lines}
<rect x="110" y="850" width="1180" height="60" rx="12" fill="#1c1a17"/><text x="700" y="890" ${font} font-size="28" font-weight="700" fill="#fff" text-anchor="middle">SAMPLE FOR TESTING ONLY. NOT VALID ANYWHERE.</text>
${marks}<text x="700" y="640" transform="rotate(-24 700 560)" ${font} font-size="260" font-weight="700" fill="#c3261a" fill-opacity=".3" text-anchor="middle">SAMPLE</text></svg>`;
}
