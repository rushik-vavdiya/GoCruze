// Wedding convoy: ready-made royal packages (the customer picks a package, not a car count).
// EDIT THIS FILE to change what the page shows. All rupee amounts are SAMPLE rates.
// Each car's rate is per car, per day (up to 10 hours and 100 km), with driver.
// Travellers and mini buses are rented from the normal Cars page (category "Traveller").

const DECORATION_PER_CAR = 3500; // flowers and ribbons, per car per day
export const convoyExtraKm = 18; // per km beyond 100 km, per car
export const convoyExtraHour = 800; // per hour beyond 10 hours, per car

// Cars that can be part of a package. `keyword` finds the car's photo in the Cars list.
const defaultCars = [
  { id: "fortuner", name: "Toyota Fortuner", price: 12000, keyword: "fortuner" },
  { id: "scorpio", name: "Mahindra Scorpio-N", price: 8000, keyword: "scorpio" },
  { id: "thar", name: "Mahindra Thar", price: 7000, keyword: "thar" },
  { id: "eclass", name: "Mercedes-Benz E-Class", price: 22000, keyword: "e-class" },
  { id: "bmw", name: "BMW 530i", price: 20000, keyword: "bmw" },
  { id: "velar", name: "Range Rover Velar", price: 35000, keyword: "range rover" },
];

const defaultPackages = [
  { id: "shahi", name: "Shahi Sawari", tag: "Small and elegant", featured: false, discount: 0, cars: { fortuner: 1, scorpio: 2 }, perks: ["Groom's car decorated with flowers", "Uniformed drivers", "Pilot car not included"] },
  { id: "baraat", name: "Royal Baraat", tag: "Most booked", featured: true, discount: 8, cars: { fortuner: 2, scorpio: 4, thar: 2 }, perks: ["All 8 cars decorated with flowers", "Uniformed drivers", "Pilot car for the convoy", "Thars lead the entry"] },
  { id: "maharaja", name: "Maharaja Entry", tag: "Luxury cars", featured: false, discount: 8, cars: { velar: 1, eclass: 2, bmw: 1, fortuner: 2 }, perks: ["Range Rover Velar for the groom", "Premium flower decoration", "Uniformed chauffeurs", "Pilot car for the convoy"] },
  { id: "grand", name: "Grand Royal", tag: "The full procession", featured: false, discount: 10, cars: { eclass: 2, fortuner: 4, scorpio: 6, thar: 4 }, perks: ["All 16 cars decorated with flowers", "Uniformed chauffeurs", "Pilot and rear-guard cars", "A convoy coordinator on the day"] },
];

export const convoyConditions = [
  "Package prices are sample prices per day, with drivers, fuel for 100 km per car, flower decoration and a bulk discount already included.",
  "Extra km are charged at ₹18 per km and extra hours at ₹800 per hour, per car. Tolls, parking and state permits are paid by the customer.",
  "Prices exclude 18% GST. A final quote is sent after we confirm the date, route and cars.",
  "A 30% advance confirms the booking. The balance is paid at least 3 days before the wedding.",
  "If a car in the package is not available, we give an equal or better car, never a lower one.",
  "Want a different mix of cars? Write it in the note and we will make a custom package for you.",
  "Decoration is flowers and ribbons only. No stickers, paint or items fixed with nails or strong glue.",
];

export const convoyRules = [
  { title: "Drivers", text: "Every car comes with a verified, licensed driver who follows the convoy leader and the traffic rules." },
  { title: "Traffic and safety", text: "No overspeeding, racing or stunts. No one sits on the roof or bonnet, or stands out of the sunroof or an open Thar while it is moving. Seat belts are a must. We do not block roads." },
  { title: "Firecrackers and weapons", text: "No firecrackers, fireworks, sparklers, firearms or aerial firing from or near the vehicles. No drinking by the driver, and no alcohol in a moving car." },
  { title: "Route and timing", text: "Share the route, stops and times in advance. Waiting beyond the booked hours is charged per hour. Roads must suit the cars, with no off-roading unless agreed." },
  { title: "Condition of cars", text: "Cars are handed over clean. Damage by passengers or guests (scratches, torn seats, stains) is charged at repair cost. No smoking or food waste inside." },
  { title: "Cancellation", text: "More than 7 days before: 90% of the advance is refunded. 3 to 7 days: 50%. Less than 3 days: no refund." },
  { title: "Insurance", text: "All cars are insured. Insurance does not cover rule violations, drunk driving, off-road use or misuse." },
];

// Everything the admin can edit (Admin > Wedding services). Used until something is saved.
export const convoyDefaults = {
  cars: defaultCars,
  packages: defaultPackages,
  decorationPerCar: DECORATION_PER_CAR,
  extraKm: convoyExtraKm,
  extraHour: convoyExtraHour,
  conditions: convoyConditions,
  rules: convoyRules,
};

export const carCount = (pkg) => Object.values(pkg.cars).reduce((a, b) => a + b, 0);

// Package price per day: cars minus the bulk discount, plus decoration for every car.
export function packagePrice(pkg, content = convoyDefaults) {
  const rate = Object.fromEntries(content.cars.map((c) => [c.id, c.price]));
  const base = Object.entries(pkg.cars).reduce((sum, [id, n]) => sum + (rate[id] || 0) * n, 0);
  const afterDiscount = Math.round((base * (100 - pkg.discount)) / 100);
  const decoration = content.decorationPerCar * carCount(pkg);
  const total = afterDiscount + decoration;
  // Round to the nearest 500 so the price looks like a package price.
  return { base, discount: base - afterDiscount, decoration, total: Math.round(total / 500) * 500 };
}

export const convoySteps = [
  ["Choose a package", "Pick the royal package that fits your baraat."],
  ["Send the booking form", "Add the date, city and pickup point."],
  ["Get the final quote", "We confirm the cars and price. Pay the advance to lock the date."],
  ["Ride in style", "Decorated cars arrive on time at your pickup point."],
];
