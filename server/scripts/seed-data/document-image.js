import crypto from "node:crypto";

const FONT = 'font-family="Arial, Helvetica, sans-serif"';
function safe(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
function text(x, y, value, size = 20, more = "") {
  return `<text x="${x}" y="${y}" ${FONT} font-size="${size}" fill="#1c1f2b" ${more}>${safe(value)}</text>`;
}
function field(x, y, label, value, size = 23) {
  return (
    text(x, y, label, 14, 'fill-opacity=".62"') +
    text(x, y + size + 4, value, size, 'font-weight="bold"')
  );
}

export function numbersFrom(key) {
  const bytes = crypto.createHash("sha256").update(String(key)).digest();
  let i = 0;
  return (max) => bytes[i++ % bytes.length] % max;
}

function portrait(x, y, w, h, key, woman) {
  const n = numbersFrom(key);
  const skin = ["#d9a679", "#c68f62", "#b57d50", "#e0b48c"][n(4)];
  const shade = ["#c08c5f", "#ab774c", "#99663c", "#c99a70"][numbersFrom(key)(4)];
  const shirt = ["#34507a", "#7a3b3b", "#e8e8ea", "#3c5a49", "#5b4a77", "#8a6a3a"][n(6)];
  const hair = ["#17130f", "#241a14", "#2d211a"][n(3)];
  const beard = !woman && n(3) > 0;
  const long = woman
    ? `<path d="M52 96c-6-62 26-78 48-78s56 16 48 80l8 78c-14 14-98 14-112 0z" fill="${hair}"/>`
    : "";
  const top = woman
    ? `<path d="M60 92c0-46 18-60 40-60s41 14 40 60c-8-22-24-38-42-42-14 14-30 22-38 42z" fill="${hair}"/>`
    : `<path d="M58 92c-8-46 12-68 44-68 34 0 50 22 40 68-4-16-6-26-14-34-18 8-38 6-56 0-8 8-10 20-14 34z" fill="${hair}"/>`;
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 200 250" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3f6fa"/><stop offset="1" stop-color="#c9d5e2"/></linearGradient>
    <radialGradient id="face" cx=".42" cy=".4" r=".75"><stop offset="0" stop-color="${skin}"/><stop offset="1" stop-color="${shade}"/></radialGradient></defs>
    <rect width="200" height="250" fill="url(#wall)"/>${long}
    <path d="M10 250c0-46 30-62 66-70h48c36 8 66 24 66 70z" fill="${shirt}"/>
    <path d="M80 150h40v32c-8 16-32 16-40 0z" fill="${shade}"/><path d="M70 182l30 30 30-30 10 6-40 46-40-46z" fill="#000" fill-opacity=".16"/>
    <ellipse cx="59" cy="105" rx="7" ry="12" fill="${shade}"/><ellipse cx="141" cy="105" rx="7" ry="12" fill="${shade}"/>
    <path d="M60 92c0-34 16-48 40-48s40 14 40 48c0 46-18 78-40 78S60 138 60 92z" fill="url(#face)"/>
    ${beard ? `<path d="M62 116c4 40 20 57 38 57s34-17 38-57c-4 12-10 16-16 17-14-5-30-5-44 0-6-1-12-5-16-17z" fill="${hair}" fill-opacity=".82"/>` : ""}
    <path d="M72 88q11-8 21-1M107 87q11-7 21 1" stroke="${hair}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <g><ellipse cx="83" cy="100" rx="8" ry="4.6" fill="#fff"/><ellipse cx="117" cy="100" rx="8" ry="4.6" fill="#fff"/><circle cx="83" cy="100" r="4" fill="#2a1a10"/><circle cx="117" cy="100" r="4" fill="#2a1a10"/></g>
    <path d="M99 102l-5 20q6 5 13 0" stroke="${shade}" stroke-width="3" fill="none"/>
    <path d="M86 141q14 8 28 0-14-6-28 0z" fill="${woman ? "#a8423f" : "#8b4d3c"}"/>${top}</svg>`;
}

function waves(w, h, colour) {
  return Array.from({ length: 26 }, (_, i) => {
    const y = (i * h) / 24;
    return `<path d="M0 ${y}C${w * 0.2} ${y - 46} ${w * 0.35} ${y + 46} ${w * 0.5} ${y}S${w * 0.8} ${y - 46} ${w} ${y}" fill="none" stroke="${colour}" stroke-opacity=".2"/>`;
  }).join("");
}

function chip(x, y) {
  return `<g transform="translate(${x} ${y})"><rect width="82" height="64" rx="9" fill="url(#gold)" stroke="#9a7a2c"/><path d="M0 21h28M0 43h28M54 21h28M54 43h28M28 0v64M54 0v64M28 32h26" stroke="#8a6b22" stroke-width="1.6" fill="none"/></g>`;
}

function code(x, y, size, key) {
  const cells = 25;
  const unit = size / cells;
  let seed = crypto.createHash("sha256").update(String(key)).digest().readUInt32BE(0);
  let out = `<rect x="${x - 8}" y="${y - 8}" width="${size + 16}" height="${size + 16}" fill="#fff"/>`;
  const corner = (r, c) => (r < 8 && c < 8) || (r < 8 && c > 16) || (r > 16 && c < 8);
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      if (!corner(r, c) && seed / 4294967296 > 0.52) {
        out += `<rect x="${(x + c * unit).toFixed(1)}" y="${(y + r * unit).toFixed(1)}" width="${(unit + 0.3).toFixed(1)}" height="${(unit + 0.3).toFixed(1)}"/>`;
      }
    }
  }
  for (const [r, c] of [
    [0, 0],
    [0, 18],
    [18, 0],
  ]) {
    const a = x + c * unit;
    const b = y + r * unit;
    out += `<rect x="${a}" y="${b}" width="${7 * unit}" height="${7 * unit}"/><rect x="${a + unit}" y="${b + unit}" width="${5 * unit}" height="${5 * unit}" fill="#fff"/><rect x="${a + 2 * unit}" y="${b + 2 * unit}" width="${3 * unit}" height="${3 * unit}"/>`;
  }
  return `<g fill="#14161d">${out}</g>`;
}

function signature(x, y, key) {
  const n = numbersFrom(`sign ${key}`);
  let d = `M0 ${20 + n(12)}`;
  for (let i = 0; i < 7; i++) {
    d += `q${6 + n(8)} ${-34 + n(24)} ${14 + n(8)} ${n(14) - 6}t${5 + n(6)} ${n(16) - 8}`;
  }
  return `<path transform="translate(${x} ${y})" d="${d}" fill="none" stroke="#1d2f6f" stroke-width="2.6" stroke-linecap="round"/>`;
}

function stamp(x, y, line, colour = "#26408b") {
  return `<g transform="translate(${x} ${y}) rotate(-14)" fill="none" stroke="${colour}" stroke-opacity=".75"><circle r="66" stroke-width="4"/><circle r="50" stroke-width="1.6"/><text text-anchor="middle" y="-6" ${FONT} font-size="14" font-weight="bold" fill="${colour}" fill-opacity=".8" stroke="none">${safe(line)}</text><text text-anchor="middle" y="17" ${FONT} font-size="13" fill="${colour}" fill-opacity=".8" stroke="none">SPECIMEN</text></g>`;
}

function specimen(x, y, size, turn = -24) {
  return `<text x="${x}" y="${y}" text-anchor="middle" transform="rotate(${turn} ${x} ${y})" ${FONT} font-size="${size}" font-weight="bold" letter-spacing="10" fill="#b3261e" fill-opacity=".13">SPECIMEN</text>`;
}

const NOTE = "Specimen for the GoCruze demo. Not a government document.";

function licence(d) {
  return `<rect width="900" height="567" fill="url(#cardA)"/>${waves(900, 567, "#3b6ea8")}
    <rect width="900" height="82" fill="#1f4e8c"/><rect y="82" width="900" height="5" fill="#e0a021"/>
    ${text(34, 38, "DRIVING LICENCE", 29, 'font-weight="bold" style="fill:#fff"')}${text(34, 65, `${d.state || "Sample State"}, licence to drive motor vehicles`, 16, 'style="fill:#d5e3f5"')}
    ${text(866, 50, "DL", 40, 'font-weight="bold" text-anchor="end" style="fill:#fff" fill-opacity=".85"')}
    ${chip(36, 112)}${field(140, 126, "Licence No.", d.number, 29)}
    ${field(36, 212, "Name", d.name)}${field(36, 276, "Date of birth", d.birth)}${field(250, 276, "Blood group", d.blood)}
    ${field(36, 340, "Date of issue", d.issued)}${field(250, 340, "Valid till", d.validTill)}
    ${field(36, 404, "Address", d.address, 18)}${field(36, 462, "Vehicle classes", d.classes || "LMV, MCWG", 21)}
    <rect x="644" y="112" width="222" height="272" fill="#fff" stroke="#8aa0bb"/>${portrait(649, 117, 212, 262, d.name, d.woman)}
    <rect x="644" y="396" width="222" height="70" fill="#fff" fill-opacity=".75"/>${signature(668, 418, d.name)}${text(755, 488, "Signature of holder", 13, 'text-anchor="middle"')}
    <g fill-opacity=".34"><circle cx="560" cy="420" r="46" fill="url(#holo)"/><circle cx="560" cy="420" r="33" fill="none" stroke="#fff" stroke-width="3" stroke-opacity=".8"/></g>
    ${specimen(410, 370, 104)}<rect y="530" width="900" height="37" fill="#1f4e8c"/>${text(450, 554, NOTE, 15, 'text-anchor="middle" style="fill:#fff"')}`;
}

function idProof(d) {
  return `<rect width="900" height="567" fill="url(#cardB)"/>${waves(900, 567, "#2f8a7a")}
    <rect width="900" height="88" fill="#0f5e55"/>${text(450, 41, "IDENTITY CARD", 30, 'font-weight="bold" text-anchor="middle" style="fill:#fff"')}${text(450, 68, "Resident photo identity", 17, 'text-anchor="middle" style="fill:#cfe9e4"')}
    <rect x="36" y="118" width="202" height="250" fill="#fff" stroke="#9db7b2"/>${portrait(41, 123, 192, 240, d.name, d.woman)}
    ${field(268, 136, "Name", d.name, 28)}${field(268, 206, "Date of birth", d.birth)}${field(460, 206, "Gender", d.woman ? "Female" : "Male")}
    ${field(268, 272, "Address", d.address, 19)}${field(268, 332, "Issued on", d.issued, 20)}
    ${code(690, 128, 172, d.name)}
    <path d="M36 402H864" stroke="#0f5e55" stroke-opacity=".5"/>${text(450, 462, d.number, 46, 'text-anchor="middle" font-weight="bold" letter-spacing="5"')}
    ${text(450, 492, "Only the last 4 digits are shown", 15, 'text-anchor="middle" fill-opacity=".62"')}
    ${specimen(450, 350, 118)}<rect y="530" width="900" height="37" fill="#0f5e55"/>${text(450, 554, NOTE, 15, 'text-anchor="middle" style="fill:#fff"')}`;
}

function registration(d) {
  return `<rect width="900" height="567" fill="url(#cardC)"/>${waves(900, 567, "#a0762c")}
    <rect width="900" height="82" fill="#5b3d12"/>${text(34, 38, "CERTIFICATE OF REGISTRATION", 28, 'font-weight="bold" style="fill:#fff"')}${text(34, 65, "Vehicle registration card", 16, 'style="fill:#f0dfc0"')}
    ${chip(36, 112)}${field(140, 126, "Registration No.", d.registration, 33)}${code(724, 112, 138, d.registration)}
    ${field(36, 222, "Owner", d.owner || "GoCruze Car Rental")}${field(470, 222, "Registered on", d.registered)}
    ${field(36, 288, "Maker and model", d.vehicle)}${field(470, 288, "Colour", d.colour)}
    ${field(36, 354, "Fuel", d.fuel)}${field(250, 354, "Seats", d.seats)}${field(470, 354, "Made in", d.year)}${field(660, 354, "Valid till", d.validTill)}
    ${field(36, 420, "Chassis No.", d.chassis, 20)}${field(470, 420, "Engine No.", d.engine, 20)}
    ${signature(700, 466, d.registration)}${text(36, 506, "Registering authority: Sample Transport Office", 15)}
    ${specimen(450, 370, 118)}<rect y="530" width="900" height="37" fill="#5b3d12"/>${text(450, 554, NOTE, 15, 'text-anchor="middle" style="fill:#fff"')}`;
}

function table(y, rows, right = 780) {
  return rows
    .map(
      ([label, value], i) =>
        `<rect x="60" y="${y + i * 44}" width="760" height="44" fill="${i % 2 ? "#fff" : "#f3f5f9"}" stroke="#cfd5e0"/>${text(78, y + 28 + i * 44, label, 18, 'fill-opacity=".72"')}${text(right, y + 28 + i * 44, value, 19, 'text-anchor="end" font-weight="bold"')}`
    )
    .join("");
}
function heading(y, value, colour) {
  return `<rect x="60" y="${y}" width="760" height="38" fill="${colour}"/>${text(78, y + 26, value, 18, 'font-weight="bold" style="fill:#fff"')}`;
}

function insurance(d) {
  return `<rect width="880" height="1180" fill="#fdfdfb"/><path d="M0 0h880v14H0z" fill="#17406d"/>
    <g transform="translate(60 50)"><path d="M0 8l34-12 34 12v26c0 22-14 36-34 46C14 70 0 56 0 34z" fill="#17406d"/><path d="M18 34l12 13 22-26" stroke="#fff" stroke-width="7" fill="none"/></g>
    ${text(148, 82, d.insurer, 31, 'font-weight="bold" style="fill:#17406d"')}${text(148, 110, "Motor insurance", 17)}
    ${text(820, 78, "Policy No.", 15, 'text-anchor="end"')}${text(820, 104, d.policy, 20, 'text-anchor="end" font-weight="bold"')}
    ${text(440, 182, "CERTIFICATE OF INSURANCE AND POLICY SCHEDULE", 23, 'text-anchor="middle" font-weight="bold"')}${text(440, 208, "Package policy for a passenger carrying vehicle", 17, 'text-anchor="middle"')}
    ${heading(236, "Insured and period", "#17406d")}${table(274, [
      ["Name of the insured", d.owner || "GoCruze Car Rental"],
      ["Cover starts", d.from],
      ["Cover ends (midnight)", d.validTill],
    ])}
    ${heading(424, "Vehicle", "#17406d")}${table(462, [
      ["Registration No.", d.registration],
      ["Maker and model", d.vehicle],
      ["Year / Fuel / Seats", `${d.year} / ${d.fuel} / ${d.seats}`],
      ["Chassis No.", d.chassis],
      ["Engine No.", d.engine],
    ])}
    ${heading(700, "Premium", "#17406d")}${table(738, [
      ["Own damage", d.own],
      ["Third party", d.third],
      ["GST 18%", d.tax],
      ["Total paid", d.total],
    ])}
    ${text(60, 952, "This certificate must be kept in the vehicle. Report any accident to the insurer", 15)}${text(60, 974, "within 24 hours. Cover is not valid for racing or for driving without a licence.", 15)}
    ${code(66, 1000, 104, d.policy)}${stamp(520, 1056, "MOTOR DEPT")}${signature(630, 1040, d.policy)}${text(716, 1112, "Authorised signatory", 15, 'text-anchor="middle"')}
    ${specimen(440, 640, 150, -38)}${text(440, 1150, NOTE, 15, 'text-anchor="middle" fill-opacity=".7"')}`;
}

function pollution(d) {
  return `<rect width="880" height="1180" fill="#fbfdf8"/><rect x="26" y="26" width="828" height="1128" fill="none" stroke="#2f6b34" stroke-width="5"/><rect x="38" y="38" width="804" height="1104" fill="none" stroke="#2f6b34"/>
    ${text(440, 104, "POLLUTION UNDER CONTROL", 35, 'text-anchor="middle" font-weight="bold" style="fill:#2f6b34"')}${text(440, 138, "Emission test certificate", 20, 'text-anchor="middle"')}
    ${text(60, 196, `Certificate No. ${d.certificate}`, 18)}${text(820, 196, `Tested on ${d.from}, 11:24 am`, 18, 'text-anchor="end"')}
    ${heading(222, "Vehicle", "#2f6b34")}${table(260, [
      ["Registration No.", d.registration],
      ["Maker and model", d.vehicle],
      ["Year / Fuel", `${d.year} / ${d.fuel}`],
      ["Emission standard", "Bharat Stage VI"],
    ])}
    ${heading(462, "Test result", "#2f6b34")}${table(500, [
      ["Carbon monoxide, limit 0.30 %", `${d.co} %`],
      ["Hydrocarbon, limit 200 ppm", `${d.hc} ppm`],
      ["Engine speed at the test", `${d.rpm} rpm`],
    ])}
    <rect x="60" y="664" width="760" height="120" fill="#e4f2df" stroke="#2f6b34" stroke-width="2"/>${text(90, 740, "PASS", 58, 'font-weight="bold" style="fill:#2f6b34"')}${text(790, 712, "Valid till", 18, 'text-anchor="end"')}${text(790, 752, d.validTill, 34, 'text-anchor="end" font-weight="bold"')}
    ${code(66, 836, 170, d.certificate)}${text(280, 858, "Test centre", 15)}${text(280, 886, "Sample Emission Test Centre", 21, 'font-weight="bold"')}${text(280, 912, d.city || "Surat", 18)}
    ${stamp(530, 1000, "TEST CENTRE", "#2f6b34")}${signature(630, 960, d.certificate)}${text(716, 1036, "Operator", 15, 'text-anchor="middle"')}
    ${specimen(440, 620, 150, -38)}${text(440, 1120, NOTE, 15, 'text-anchor="middle" fill-opacity=".7"')}`;
}

function meter(d) {
  const dial = (x, max, step, unit, angle) => {
    let marks = "";
    for (let v = 0; v <= max; v += step) {
      const a = ((-215 + (250 * v) / max) * Math.PI) / 180;
      marks += `<path d="M${x + 190 * Math.cos(a)} ${370 + 190 * Math.sin(a)}L${x + 210 * Math.cos(a)} ${370 + 210 * Math.sin(a)}" stroke="#fff" stroke-width="5"/><text x="${x + 158 * Math.cos(a)}" y="${379 + 158 * Math.sin(a)}" text-anchor="middle" ${FONT} font-size="25" fill="#e9edf5">${v}</text>`;
    }
    return `<circle cx="${x}" cy="370" r="232" fill="#0b0d12" stroke="#3a404d" stroke-width="10"/><circle cx="${x}" cy="370" r="218" fill="url(#dial)"/>${marks}<path transform="rotate(${angle} ${x} 370)" d="M${x - 24} 364L${x + 176} 368v4L${x - 24} 376z" fill="#ff4a2e"/><circle cx="${x}" cy="370" r="26" fill="#1a1d25" stroke="#454c5b" stroke-width="3"/><text x="${x}" y="490" text-anchor="middle" ${FONT} font-size="21" fill="#9aa4b8">${unit}</text>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><defs><radialGradient id="dial"><stop offset="0" stop-color="#1d2636"/><stop offset="1" stop-color="#0a0c12"/></radialGradient><linearGradient id="dash" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2e36"/><stop offset="1" stop-color="#0e0f13"/></linearGradient></defs>
    <rect width="1200" height="800" fill="url(#dash)"/><path d="M40 700C20 220 200 70 600 70s580 150 560 630z" fill="#07080b"/>
    ${dial(320, 8, 1, "x1000 r/min", -215)}${dial(880, 220, 20, "km/h", -215)}
    <rect x="462" y="250" width="276" height="250" rx="14" fill="#0e1a2b" stroke="#2c3b52" stroke-width="3"/>
    <text x="600" y="296" text-anchor="middle" ${FONT} font-size="22" fill="#9cc3ff">${safe(d.time)}</text><text x="600" y="340" text-anchor="middle" ${FONT} font-size="20" fill="#7f93b2">ODO</text>
    <text x="600" y="400" text-anchor="middle" font-family="Courier New, monospace" font-size="54" font-weight="bold" fill="#eef5ff">${safe(d.reading)}</text><text x="600" y="430" text-anchor="middle" ${FONT} font-size="20" fill="#7f93b2">km</text>
    <g fill="#5fd38a">${Array.from({ length: 8 }, (_, i) => `<rect x="${506 + i * 24}" y="455" width="18" height="20" fill-opacity="${i < d.fuel ? 1 : 0.15}"/>`).join("")}</g>
    <circle cx="420" cy="620" r="13" fill="#ff5a36"/><circle cx="780" cy="620" r="13" fill="#ffb900"/><path d="M200 120C420 60 760 60 960 110L700 420H330z" fill="#fff" fill-opacity=".045"/></svg>`;
}

const cards = { licence, idProof, registration };
const papers = { insurance, pollution };

function gradient(id, a, b, c) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
}

export function makeDocumentSvg(kind, data, { blurry = false } = {}) {
  if (kind === "meter") {
    return meter(data);
  }
  const paper = papers[kind];
  const draw = paper || cards[kind];
  const [W, H, w, h] = paper ? [1040, 1340, 880, 1180] : [1200, 800, 900, 567];
  const n = numbersFrom(`${kind} ${data.name || data.registration}`);
  const turn = (n(30) - 15) / (paper ? 14 : 6);
  const [a, b] = [
    ["#8a5d3b", "#5d3a22"],
    ["#6b7078", "#3f444c"],
    ["#a98a67", "#7a5f42"],
    ["#4f5a66", "#2c343d"],
  ][n(4)];
  const grain = Array.from(
    { length: 16 },
    (_, i) =>
      `<path d="M0 ${(i * H) / 15}q${W / 4} ${n(24) - 12} ${W / 2} 0t${W / 2} 0" stroke="#000" stroke-opacity=".1" stroke-width="${1 + n(4)}" fill="none"/>`
  ).join("");
  const x = (W - w) / 2;
  const y = (H - h) / 2;
  const r = paper ? 2 : 30;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>
    ${gradient("desk", a, b, a)}${gradient("cardA", "#e6f0fb", "#f7fafd", "#cfe0f3")}${gradient("cardB", "#e3f4ef", "#fbfdf9", "#cfe8df")}${gradient("cardC", "#f8efdc", "#fffdf7", "#ecdcb9")}${gradient("gold", "#f3dc92", "#d1ab4a", "#f0d684")}${gradient("holo", "#74d3ff", "#f6a8ff", "#a8ffcf")}
    ${gradient("light", "rgb(255,255,255)", "rgb(255,255,255)", "rgb(0,0,0)")}
    <clipPath id="edge"><rect width="${w}" height="${h}" rx="${r}"/></clipPath><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="16"/></filter><filter id="bad"><feGaussianBlur stdDeviation="7"/></filter></defs>
    <g ${blurry ? 'filter="url(#bad)"' : ""}><rect width="${W}" height="${H}" fill="url(#desk)"/>${grain}
    <g transform="rotate(${turn.toFixed(2)} ${W / 2} ${H / 2}) translate(${x} ${y})">
      <rect x="8" y="16" width="${w}" height="${h}" rx="${r}" fill="#000" fill-opacity=".5" filter="url(#soft)"/>
      <g clip-path="url(#edge)">${draw(data)}<path d="M${w * 0.55} 0H${w * 0.8}L${w * 0.35} ${h}H${w * 0.1}z" fill="#fff" fill-opacity=".09"/></g>
    </g><rect width="${W}" height="${H}" fill="url(#light)" fill-opacity=".07"/></g></svg>`;
}
