// Helicopter wedding entry: rates, conditions and rules.
// EDIT THIS FILE to change what the page shows. The rupee amounts are SAMPLE rates:
// replace them with the price your helicopter operator quotes you.
// Flights are flown by a licensed operator; confirm every rule below with them.

export const helicopterPackages = [
  {
    id: "entry",
    name: "Wedding Entry",
    flight: "10 – 15 min",
    price: 150000,
    note: "Takeoff from a nearby helipad, landing at the venue lawn.",
    includes: ["One-way flight, up to 3 passengers", "Ground crew and safety briefing", "Photographer allowed on board (counts as a passenger)", "Red-carpet landing coordination"],
  },
  {
    id: "vidaai",
    name: "Entry + Vidaai",
    flight: "2 flights, same day",
    price: 275000,
    featured: true,
    note: "Grand arrival for the groom or bride, and a send-off after the ceremony.",
    includes: ["Two one-way flights, up to 3 passengers each", "Helicopter waits at the venue between flights", "Ground crew and safety briefing", "Flower-petal shower pass (only if the operator and venue approve)"],
  },
  {
    id: "scenic",
    name: "Scenic Round Trip",
    flight: "30 min",
    price: 320000,
    note: "A scenic loop around the city or coast for the couple and family.",
    includes: ["Round trip, up to 4 passengers", "Ground crew and safety briefing", "Pre-wedding photo flight option"],
  },
];

export const helicopterExtras = [
  { label: "Extra passenger above the package limit", price: "Not allowed. Seats are fixed by weight limit." },
  { label: "Waiting time after the first 30 minutes", price: 20000, unit: "per 15 min" },
  { label: "Car pickup to the helipad (from our fleet)", price: 6000, unit: "per trip" },
];

export const helicopterConditions = [
  "Rates are sample rates. A final quote is sent after we confirm the date, route and venue.",
  "Prices exclude 18% GST, airport or helipad charges and landing fees of the venue.",
  "A 50% advance confirms the booking. The balance is paid at least 7 days before the date.",
  "Passengers are limited by the helicopter's weight limit, not only seat count. Each passenger is weighed or declares weight at booking. Heavy decorations or luggage reduce the seats.",
  "Minimum age for passengers is 5 years. Children under 12 must travel with an adult.",
  "The couple's clothing (long trains, veils, dupattas) must be kept clear of the rotors. The crew will tell you how to board and when to hold the dress.",
  "No smoking, sparklers, open flame, confetti cannons or drones near the helicopter.",
  "Photographers and videographers need a seat. Flying camera drones near a helicopter is not allowed.",
];

export const helicopterRules = [
  {
    title: "Permissions",
    text: "A landing site needs permission from local authorities and the airspace regulator. In India this usually means the DGCA-approved operator, local district administration, police and the landowner or venue. We help with the paperwork, but approval can take 7 to 14 days. Book early.",
  },
  {
    title: "Landing area",
    text: "A flat, open, clear area is needed, typically at least 30 m × 30 m, free of wires, tents, trees and loose objects, with firm ground. The venue must keep crowds behind a barrier at least 30 m away. A fire extinguisher and a ground marshal are required.",
  },
  {
    title: "Weather",
    text: "Flights are done only in good visibility and wind, in daylight. Heavy rain, fog, strong wind or dust cancels the flight. If the pilot cancels for weather or safety, you get a reschedule or a full refund of the flight cost. This is the pilot's decision and is final.",
  },
  {
    title: "Timing",
    text: "Flights happen only between sunrise and sunset. Evening entries must land before sunset. Plan your baraat timing around this, and be ready at the helipad 30 minutes before takeoff.",
  },
  {
    title: "Safety on the ground",
    text: "Always walk to or from the helicopter only when the crew signals, and only from the front, bending low. Never go near the tail rotor. Keep hats, scarves and phones secure. No one but the crew approaches while the rotor is turning.",
  },
  {
    title: "Cancellation",
    text: "More than 15 days before: 90% refund of the advance. 7 to 15 days before: 50% refund. Less than 7 days or no-show: no refund. Cancellation by us or the pilot for safety or weather is refunded in full or rescheduled.",
  },
  {
    title: "Insurance and liability",
    text: "The operator carries passenger and third-party insurance. Passengers sign a consent and indemnity form before boarding. Passengers who are unwell, pregnant beyond the operator's limit, or under the influence of alcohol will not be allowed to fly.",
  },
];

export const helicopterSteps = [
  ["Send an enquiry", "Tell us the date, venue city and how many will fly."],
  ["Get a quote", "We check the landing site, permissions and price, then send a final quote."],
  ["Pay the advance", "50% confirms your date. Permissions are applied for."],
  ["Fly on the day", "Our crew meets you at the helipad for the briefing and the flight."],
];


// Showcase photos for the Helicopter page (editable in Admin > Wedding services).
export const helicopterGallery = [
  { url: "https://cdn.shopify.com/s/files/1/0814/7641/9755/files/white-and-gold-luxury-helicopter-at-a-palace-style-indian-wedding-in-golden-hour-light.png?v=1797941096", alt: "A white and gold luxury helicopter at a palace-style Indian wedding in golden-hour light" },
  { url: "https://cdn.shopify.com/s/files/1/0814/7641/9755/files/indian-groom-in-a-cream-and-gold-sherwani-stepping-from-a-white-helicopter-onto-a-rose-petal-red-carpet.png?v=1797941148", alt: "A groom in a cream and gold sherwani stepping from a helicopter onto a rose-petal red carpet" },
  { url: "https://cdn.shopify.com/s/files/1/0814/7641/9755/files/white-helicopter-landing-at-a-palace-wedding-venue-with-marigold-blossoms-and-flower-petals-swirling-in-golden-hour-light.png?v=1797941336", alt: "A helicopter landing at a palace wedding venue with marigold petals swirling in the air" },
  { url: "https://cdn.shopify.com/s/files/1/0814/7641/9755/files/indian-bride-and-groom-holding-hands-in-front-of-a-marigold-decorated-white-helicopter-at-golden-hour.png?v=1797941252", alt: "A bride and groom holding hands in front of a marigold-decorated helicopter" },
  { url: "https://cdn.shopify.com/s/files/1/0814/7641/9755/files/indian-bride-in-a-red-and-gold-lehenga-waving-goodbye-with-her-family-beside-a-white-helicopter.png?v=1797941264", alt: "A bride in a red and gold lehenga waving goodbye with her family beside a helicopter" },
  { url: "https://cdn.shopify.com/s/files/1/0814/7641/9755/files/close-up-of-a-white-helicopter-nose-decorated-with-orange-marigolds-and-a-red-ribbon-bow-with-sunset-reflections-on-the-cockpit-glass.png?v=1797941325", alt: "Close-up of a helicopter nose decorated with marigolds and a red ribbon bow" },
  { url: "https://cdn.shopify.com/s/files/1/0814/7641/9755/files/white-helicopter-on-an-illuminated-indian-wedding-lawn-with-fairy-lights-a-red-carpet-and-a-glowing-palace.png?v=1797941313", alt: "A helicopter on an illuminated wedding lawn with fairy lights and a glowing palace" },
  { url: "https://cdn.shopify.com/s/files/1/0814/7641/9755/files/white-helicopter-flying-above-an-illuminated-indian-palace-wedding-venue-at-sunset.png?v=1797941181", alt: "A helicopter flying above an illuminated palace wedding venue at sunset" },
  { url: "https://cdn.shopify.com/s/files/1/0814/7641/9755/files/romantic-helicopter-flight-over-green-countryside-and-a-river-toward-a-distant-palace-at-sunrise.png?v=1797941290", alt: "A romantic helicopter flight over green countryside toward a distant palace at sunrise" },
];

// Everything the admin can edit (Admin > Wedding services). Used until something is saved.
export const helicopterDefaults = {
  packages: helicopterPackages,
  extras: helicopterExtras,
  conditions: helicopterConditions,
  rules: helicopterRules,
  gallery: helicopterGallery,
};
