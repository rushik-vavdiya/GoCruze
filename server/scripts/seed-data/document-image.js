const titles = {
  licence: "Driving Licence",
  idProof: "Identity Card",
  insurance: "Motor Insurance Policy",
  registration: "Registration Certificate",
  pollution: "Pollution Under Control Certificate",
};

const colours = {
  licence: "#1e3a8a",
  idProof: "#7c2d12",
  insurance: "#14532d",
  registration: "#3f3f46",
  pollution: "#365314",
};

function escapeText(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function makeDocumentSvg(kind, rows) {
  const colour = colours[kind] || "#3f3f46";
  const title = titles[kind] || "Document";

  let rowText = "";
  rows.forEach((row, index) => {
    const y = 200 + index * 52;
    rowText += `
      <text x="250" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="17" fill="#78716c">${escapeText(row.label)}</text>
      <text x="250" y="${y + 24}" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="bold" fill="#1c1917">${escapeText(row.value)}</text>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="860" height="540" viewBox="0 0 860 540">
    <clipPath id="card"><rect width="860" height="540" rx="24"/></clipPath>
    <g clip-path="url(#card)">
    <rect width="860" height="540" fill="#fafaf9"/>
    <rect width="860" height="96" fill="${colour}"/>
    <text x="40" y="58" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="bold" fill="#ffffff">${escapeText(title)}</text>
    <text x="820" y="58" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-size="16" fill="#ffffff" opacity="0.8">INDIA</text>
    <rect x="40" y="140" width="170" height="210" rx="10" fill="#e7e5e4"/>
    <circle cx="125" cy="215" r="38" fill="#d6d3d1"/>
    <rect x="70" y="265" width="110" height="60" rx="30" fill="#d6d3d1"/>
    ${rowText}
    <text x="430" y="400" text-anchor="middle" transform="rotate(-18 430 400)" font-family="Arial, Helvetica, sans-serif" font-size="110" font-weight="bold" fill="#dc2626" opacity="0.14">SAMPLE</text>
    <rect x="0" y="484" width="860" height="56" fill="#fef3c7"/>
    <text x="430" y="519" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="17" font-weight="bold" fill="#92400e">SAMPLE DOCUMENT FOR TESTING ONLY - NOT A REAL DOCUMENT</text>
    </g>
    <rect x="1" y="1" width="858" height="538" rx="24" fill="none" stroke="#d6d3d1" stroke-width="2"/>
  </svg>`;
}
