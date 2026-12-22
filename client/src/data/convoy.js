// Wedding convoy (bulk rent): fleet, rates, conditions and rules.
// EDIT THIS FILE to change what the page shows. All rupee amounts are SAMPLE rates:
// replace them with your real prices. Prices are per car, per day (up to 10 hours, 100 km), with driver.

export const convoyCars = [
  { id: "fortuner", match: /fortuner/i, name: "Toyota Fortuner", kind: "Premium SUV", seats: 7, price: 12000 },
  { id: "scorpio", match: /scorpio/i, name: "Mahindra Scorpio-N", kind: "SUV", seats: 7, price: 8000 },
  { id: "thar", match: /thar/i, name: "Mahindra Thar", kind: "Open-top 4x4", seats: 4, price: 7000 },
  { id: "innova", match: /innova/i, name: "Toyota Innova Crysta", kind: "Family MPV", seats: 7, price: 7500 },
  { id: "eclass", match: /e-class/i, name: "Mercedes-Benz E-Class", kind: "Luxury sedan", seats: 4, price: 22000 },
  { id: "bmw5", match: /bmw/i, name: "BMW 5 Series (530i)", kind: "Luxury sedan", seats: 4, price: 20000 },
  { id: "rangerover", match: /range rover/i, name: "Range Rover Velar", kind: "Luxury SUV", seats: 4, price: 35000 },
  // Group vehicles with driver. Put a photo URL (or a file in /public) in `image` when you have one.
  { id: "traveller12", name: "Force Traveller 12-seater", kind: "Traveller · guests", seats: 12, price: 9000, image: "" },
  { id: "traveller17", name: "Force Traveller 17-seater", kind: "Traveller · guests", seats: 17, price: 11000, image: "" },
  { id: "minibus26", name: "Mini Bus 26-seater", kind: "Mini bus · guests", seats: 26, price: 16000, image: "" },
];

// Ready-made combinations the customer can start from.
export const convoyPresets = [
  { name: "Baraat Classic", note: "Groom's car plus family SUVs", cars: { fortuner: 2, scorpio: 4, thar: 2 } },
  { name: "Royal Entry", note: "Luxury cars for the couple and close family", cars: { rangerover: 1, eclass: 2, fortuner: 2 } },
  { name: "With Guest Bus", note: "Cars for family plus a mini bus for guests", cars: { fortuner: 2, scorpio: 2, thar: 1, minibus26: 1 } },
  { name: "Small Convoy", note: "Minimum size convoy", cars: { fortuner: 1, scorpio: 2 } },
];

export const convoyAddons = [
  { id: "decor", label: "Flower decoration per car", price: 3500, perCar: true },
  { id: "chauffeur", label: "Uniformed chauffeur per car", price: 1500, perCar: true },
  { id: "escort", label: "Pilot / escort vehicle for the whole convoy", price: 6000, perCar: false },
];

export const convoyMinCars = 3;
export const convoyMaxCars = 20;
export const convoyExtraKm = 18; // per km beyond 100 km, per car
export const convoyExtraHour = 800; // per hour beyond 10 hours, per car
export const convoyDiscount = [
  { from: 5, percent: 5 },
  { from: 8, percent: 8 },
  { from: 12, percent: 10 },
];

export const convoyConditions = [
  "Rates are sample rates per car, per day of up to 10 hours and 100 km, with a driver and fuel for the included distance.",
  `A convoy is at least ${convoyMinCars} cars. Bigger convoys get a discount: 5% from 5 cars, 8% from 8 cars, 10% from 12 cars.`,
  "Extra km and extra hours are charged per car. Parking, tolls and state permits are extra and paid by the customer.",
  "Prices exclude 18% GST. A final quote is sent after we confirm the date, route and the exact cars.",
  "A 30% advance confirms the booking. The balance is paid at least 3 days before the wedding.",
  "A security deposit is taken only for self-drive cars and is refunded after the cars are checked.",
  "Cars of the same type are guaranteed. If a specific car is not available we offer an equal or better one, never a lower one.",
  "Decoration is limited to flowers and ribbons that do not damage paint. No stickers, paint, or items fixed with nails or strong glue.",
];

export const convoyRules = [
  {
    title: "Drivers",
    text: "Every car comes with a verified, licensed driver. Drivers follow the convoy leader and traffic rules. Self-drive of convoy cars is allowed only with our approval, a valid licence, and a deposit.",
  },
  {
    title: "Traffic and safety",
    text: "No overspeeding, racing, stunts or sitting on the roof or bonnet. Dancing or standing out of the sunroof or an open Thar while moving is not allowed. Passengers must wear seat belts. The convoy keeps to the road rules, and we do not block roads.",
  },
  {
    title: "Firecrackers and weapons",
    text: "No firecrackers, fireworks, sparklers, firearms or aerial firing from or near the vehicles. Alcohol must not be drunk by the driver and not consumed in a moving car.",
  },
  {
    title: "Route and timing",
    text: "Share the route, stops and times in advance. Waiting time beyond the booked hours is charged per hour. The route must stay on roads suitable for the cars (no off-roading, even for the Thar, unless agreed).",
  },
  {
    title: "Condition of cars",
    text: "Cars are handed over clean and inspected. Damage caused by passengers or guests (scratches, torn seats, stains, broken parts) is charged at the repair cost. Smoking and food waste inside the cars are not allowed.",
  },
  {
    title: "Cancellation and changes",
    text: "More than 7 days before: 90% of the advance is refunded. 3 to 7 days before: 50% is refunded. Less than 3 days: no refund. You can reduce the number of cars up to 3 days before, and add cars subject to availability.",
  },
  {
    title: "Insurance",
    text: "All cars are insured. Insurance does not cover damage from rule violations, drunk driving, off-road use or misuse.",
  },
];

export const convoySteps = [
  ["Build your convoy", "Pick how many of each car, or start from a ready-made combination."],
  ["Send the enquiry", "Add the date, city, pickup point and route."],
  ["Get a final quote", "We confirm the cars and send the price. Pay the advance to lock the date."],
  ["Ride in style", "Cars arrive decorated and on time at your pickup point."],
];

// Estimate for a chosen convoy. `counts` is { carId: quantity }.
export function convoyEstimate(counts, days, addons) {
  const cars = convoyCars.reduce((n, c) => n + (counts[c.id] || 0), 0);
  const base = convoyCars.reduce((sum, c) => sum + (counts[c.id] || 0) * c.price, 0) * days;
  const percent = [...convoyDiscount].reverse().find((d) => cars >= d.from)?.percent || 0;
  const discount = Math.round((base * percent) / 100);
  const extras = convoyAddons.reduce((sum, a) => (addons[a.id] ? sum + a.price * (a.perCar ? cars : 1) * days : sum), 0);
  return { cars, base, percent, discount, extras, total: base - discount + extras };
}
