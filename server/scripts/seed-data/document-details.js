import { numbersFrom } from "./document-image.js";

const women = new Set([
  "Priya",
  "Sneha",
  "Ananya",
  "Meera",
  "Kavya",
  "Isha",
  "Neha",
  "Pooja",
  "Riya",
  "Diya",
  "Nisha",
  "Hetal",
  "Mansi",
  "Divya",
  "Farida",
]);
const streets = [
  "Lake View Road",
  "Station Road",
  "Ring Road",
  "Gandhi Nagar",
  "Shanti Society",
  "Park Avenue",
  "Temple Street",
  "Nehru Colony",
];
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const states = {
  KA: "Karnataka",
  MH: "Maharashtra",
  DL: "Delhi",
  GJ: "Gujarat",
  TN: "Tamil Nadu",
  RJ: "Rajasthan",
};
const cities = {
  KA: "Bengaluru",
  MH: "Mumbai",
  DL: "New Delhi",
  GJ: "Ahmedabad",
  TN: "Chennai",
  RJ: "Jaipur",
};
function rupees(value) {
  return `₹${value.toLocaleString("en-IN")}`;
}

export function formatDate(value) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
function yearsBefore(value, years) {
  const date = new Date(value);
  date.setUTCFullYear(date.getUTCFullYear() - years);
  return date;
}

export function personPaper(kind, person, { licenceNumber, expiresAt, city } = {}) {
  const n = numbersFrom(person.name);
  const code = (licenceNumber || "GJ").slice(0, 2);
  const common = {
    name: person.name,
    woman: women.has(person.name.split(" ")[0]),
    birth: `${1 + n(28)} ${months[n(12)]} ${1980 + n(18)}`,
    address: `${1 + n(98)}, ${streets[n(streets.length)]}, ${city || cities[code] || "Ahmedabad"}`,
  };
  if (kind === "idProof") {
    return {
      ...common,
      number: `XXXX XXXX ${person.phone.slice(-4)}`,
      issued: `${1 + n(28)} ${months[n(12)]} ${2014 + n(8)}`,
    };
  }
  const until = expiresAt || "2035-01-01";
  return {
    ...common,
    number: (licenceNumber || "SAMPLE0000000000").replace(/^(.{4})/, "$1 "),
    state: states[code],
    blood: ["O+", "B+", "A+", "AB+", "O-"][n(5)],
    issued: formatDate(yearsBefore(until, 20)),
    validTill: formatDate(until),
    classes: ["LMV, MCWG", "LMV", "LMV-TR, MCWG"][n(3)],
  };
}

export function carPaper(car, { expiresAt, insurer }) {
  const n = numbersFrom(car.registration);
  const digits = (count) => Array.from({ length: count }, () => n(10)).join("");
  const own = 8000 + n(90) * 110;
  const third = 3416;
  const tax = Math.round((own + third) * 0.18);
  const fuel = car.fuel === "cng" ? "CNG" : car.fuel[0].toUpperCase() + car.fuel.slice(1);
  return {
    registration: car.registration,
    vehicle: car.displayName,
    colour: car.colour,
    fuel,
    seats: car.seats,
    year: car.year,
    registered: `${1 + n(28)} ${months[n(12)]} ${car.year}`,
    validTill: formatDate(expiresAt),
    from: formatDate(yearsBefore(expiresAt, 1)),
    chassis: `XXXXXXXXXXXXX${digits(4)}`,
    engine: `XXXXXXX${digits(4)}`,
    insurer: insurer || "Sample General Insurance",
    policy: `SGI/${new Date(expiresAt).getUTCFullYear() - 1}/${digits(6)}`,
    own: rupees(own),
    third: rupees(third),
    tax: rupees(tax),
    total: rupees(own + third + tax),
    certificate: `SMP${digits(7)}`,
    co: (0.04 + n(16) / 100).toFixed(2),
    hc: 30 + n(90),
    rpm: 760 + n(140),
  };
}
