// Adds 4 sample group trips with photos, places, benefits and rules.
// Safe to run again: a trip whose title already exists is skipped.
// With --update, existing sample trips get the new text and photos (seats already booked are kept).
//
//   npm run add-trips
//   npm run add-trips -- --dry-run
//   npm run add-trips -- --update
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { Trip } from "../src/modules/trip/trip.model.js";

const dryRun = process.argv.includes("--dry-run");
const update = process.argv.includes("--update");
const photo = (id) => ({ url: `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=75`, publicId: "" });

// Every photo was checked by eye to match its trip. Each trip has its own banner,
// and the banner is never repeated in the gallery or in another trip.
const photos = {
  // Golden Triangle
  tajArch: photo("1548013146-72479768bada"), indiaGate: photo("1587474260584-136574528ed5"), humayun: photo("1597040663342-45b6af3d91a5"),
  tajGarden: photo("1524492412937-b28074a5d7da"), hawaMahal: photo("1603262110263-fb0112e7cc33"), amber: photo("1599661046827-dacff0c0f09a"),
  // Kasol & Parvati Valley (Himachal)
  himalaya: photo("1593181629936-11c609b8db9b"), river: photo("1609920658906-8223bd289001"), tealPeaks: photo("1605649487212-47bdab064df7"),
  snowTrek: photo("1626621341517-bbf3d9990a23"), starNight: photo("1519681393784-d120267933ba"),
  // Mumbai to Goa
  gateway: photo("1570168007204-dfb528c6958f"), marineDrive: photo("1567157577867-05ccb1388e66"), csmt: photo("1566552881560-0be862a7c445"),
  beach: photo("1512343879784-a960bf40e7f2"), beachHuts: photo("1587922546307-776227941871"), palms: photo("1614082242765-7c98ca0f3df3"),
  // Kerala
  houseboat: photo("1593693397690-362cb9666fc2"), canal: photo("1602216056096-3b40cc0c9944"), backwater: photo("1506461883276-594a12b11cf3"), jungleCanal: photo("1590050752117-238cb0fb12b1"),
};

const day = (iso) => new Date(`${iso}T00:00:00`);

// "was" lists older titles of the same trip, so "--update" can find and rename it.
const trips = [
  {
    title: "Golden Triangle: Delhi, Agra & Jaipur",
    summary: "Five days through India's most loved route: the Taj Mahal at sunrise, Mughal forts and the pink city.",
    description: "Travel in a comfortable AC car with an experienced driver through Delhi, Agra and Jaipur.\n\nSee India Gate and Humayun's Tomb in Delhi, watch the Taj Mahal at sunrise, and finish in Jaipur with Amber Fort, Hawa Mahal and the bazaars. Hotels, breakfast and all road travel are planned for you.",
    places: ["Delhi", "Agra", "Fatehpur Sikri", "Jaipur", "Amber Fort"],
    banner: photos.tajArch,
    images: [photos.indiaGate, photos.humayun, photos.tajGarden, photos.hawaMahal, photos.amber],
    startDate: day("2027-02-06"), days: 5, maxMembers: 20, pricePerMember: 14500,
    benefits: ["AC car with an experienced driver", "4 nights in 3-star hotels (twin sharing)", "Daily breakfast included", "Taj Mahal sunrise visit", "Trip captain with the group all days", "Toll, parking and fuel included"],
    rules: ["Be at the pickup point 15 minutes before the start time", "Carry a valid photo ID for hotel check-in", "Monument tickets are paid by each member", "Seats are confirmed after the advance payment", "Cancel 7 days before the trip for a full refund"],
  },
  {
    title: "Kasol & Parvati Valley Escape",
    summary: "Six days of river walks, mountain views, cafes and starry nights in Himachal.",
    description: "Leave the city behind and spend six days in the Parvati Valley. Walk along the river in Kasol, trek to Chalal, visit Manikaran and enjoy bonfire evenings under a sky full of stars.\n\nA small group, local stays and a relaxed pace, so you really rest.",
    places: ["Chandigarh", "Kasol", "Chalal", "Manikaran", "Tosh"],
    banner: photos.himalaya,
    images: [photos.river, photos.tealPeaks, photos.snowTrek, photos.starNight],
    startDate: day("2027-03-13"), days: 6, maxMembers: 16, pricePerMember: 18900,
    benefits: ["Pickup and drop from Chandigarh", "5 nights in riverside stays", "Breakfast and dinner included", "Bonfire and music night", "Guided Chalal trek", "First-aid kit and trip captain"],
    rules: ["Carry warm clothes and comfortable shoes", "No loud music after 10 pm in the stays", "Follow the trek guide at all times", "Alcohol and smoking only in allowed places", "Cancel 10 days before the trip for a full refund"],
  },
  {
    title: "Mumbai to Goa Coastal Road Trip",
    was: ["Mumbai to Konkan Coast Road Trip"],
    summary: "Five days from the Gateway of India down the west coast to the beaches of Goa.",
    description: "Start in Mumbai with the Gateway of India and Marine Drive, then drive down the coast with stops at Alibaug, Ganpatipule and Tarkarli, and finish on the beaches of Goa.\n\nPerfect for friends and families who want sea, food and easy driving.",
    places: ["Mumbai", "Alibaug", "Ganpatipule", "Tarkarli", "Goa"],
    banner: photos.gateway,
    images: [photos.marineDrive, photos.csmt, photos.beach, photos.beachHuts, photos.palms],
    startDate: day("2027-02-19"), days: 5, maxMembers: 24, pricePerMember: 11500,
    benefits: ["Comfortable AC cars with drivers", "4 nights in beach-side stays", "Breakfast included", "Water sports at Tarkarli (one session)", "Seafood dinner on the last night"],
    rules: ["Swim only in the allowed areas and follow the lifeguard", "Keep the beaches clean", "Be on time at every stop, the group moves together", "Cancel 5 days before the trip for a full refund"],
  },
  {
    title: "Kerala Backwaters Escape",
    was: ["Tamil Nadu Temple Trail"],
    summary: "Four slow days on the Kerala backwaters: houseboat stays, palm-lined canals and fresh local food.",
    description: "Fly into Kochi and spend four relaxed days around the backwaters. Cruise through the canals of Alleppey on a houseboat, visit Kumarakom and the Vembanad lake, and eat fresh Kerala meals cooked on board.\n\nNo rush, no long drives, just water, palms and good company.",
    places: ["Kochi", "Alleppey", "Kumarakom", "Vembanad Lake"],
    banner: photos.houseboat,
    images: [photos.canal, photos.backwater, photos.jungleCanal],
    startDate: day("2027-04-10"), days: 4, maxMembers: 18, pricePerMember: 12800,
    benefits: ["Overnight stay on a houseboat", "All meals on the houseboat", "Pickup and drop at Kochi", "Village canoe ride", "Local guide for the backwater tour"],
    rules: ["Life jackets must be worn on the canoe ride", "No plastic is allowed on the houseboat", "Keep the water clean, no waste in the lake", "Seats are confirmed after the advance payment", "Cancel 7 days before the trip for a full refund"],
  },
];

await connectDatabase();
let changed = 0;
for (const { was = [], ...trip } of trips) {
  const old = await Trip.findOne({ title: { $in: [trip.title, ...was] } });
  if (old && !update) {
    console.log(`Skipped (already there): ${old.title}`);
    continue;
  }
  if (!dryRun) {
    if (old) {
      if (old.maxMembers > trip.maxMembers || old.bookedMembers > trip.maxMembers) trip.maxMembers = Math.max(trip.maxMembers, old.bookedMembers);
      old.set(trip);
      await old.save();
    } else await Trip.create(trip);
  }
  console.log(`${dryRun ? "Would " : ""}${old ? "update" : "add"}: ${trip.title}`);
  changed += 1;
}
console.log(`${dryRun ? "Dry run: " : ""}${changed} trip(s) ${dryRun ? "would be " : ""}changed.`);
await mongoose.disconnect();
