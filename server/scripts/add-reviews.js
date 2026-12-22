// Adds 200 sample customers, each with one review (the site allows one review per user).
//
// Names, cities, trips and comments are mixed so no two reviews read the same.
// Review dates are spread over the last 12 months. About 70% are 5 stars, 22% are 4 stars,
// the rest are 3 stars, so the average stays believable (about 4.6).
//
// Sample customers use emails like name.123@reviews.example.com. Safe to run again:
// it stops if sample reviewers already exist (use --force to add another 200).
//
//   npm run add-reviews
//   npm run add-reviews -- --dry-run
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { User } from "../src/modules/user/user.model.js";
import { Review } from "../src/modules/review/review.model.js";

const COUNT = 200;
const DOMAIN = "reviews.example.com";
const dryRun = process.argv.includes("--dry-run");
const force = process.argv.includes("--force");
const replace = process.argv.includes("--replace");

// Small seeded random generator, so a dry run and a real run look the same
let seed = 20261222;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const pick = (list) => list[Math.floor(rand() * list.length)];

const first = ["Aarav", "Vivaan", "Aditya", "Arjun", "Rohan", "Karan", "Rahul", "Amit", "Nikhil", "Siddharth", "Harsh", "Jay", "Dhruv", "Manav", "Yash", "Kunal", "Varun", "Tushar", "Parth", "Raj", "Priya", "Ananya", "Sneha", "Meera", "Kavya", "Isha", "Neha", "Pooja", "Riya", "Diya", "Aditi", "Shreya", "Nisha", "Tanvi", "Komal", "Hetal", "Krupa", "Mansi", "Bhavna", "Divya"];
const last = ["Sharma", "Patel", "Mehta", "Shah", "Desai", "Joshi", "Nair", "Iyer", "Reddy", "Singh", "Gupta", "Verma", "Kapoor", "Malhotra", "Bhatt", "Trivedi", "Parekh", "Modi", "Thakkar", "Chauhan", "Rao", "Menon", "Pillai", "Kulkarni", "Deshmukh", "Jain", "Agarwal", "Saxena", "Bansal", "Vyas"];

// Trips that fit each kind of car, so a Thar review talks about hills and a BMW review about a wedding or meeting
const tripsByCategory = {
  SUV: ["a weekend trip to Saputara", "a drive to Mount Abu", "a trip to Gir National Park", "a hill station drive", "a long highway drive", "a trip to the Rann of Kutch", "a family trip to Lonavala", "a ghat road drive during the monsoon"],
  Hatchback: ["daily office commute", "a quick city rental", "a day of errands around {city}", "a college reunion trip", "an airport run", "a short getaway", "shopping and a movie night"],
  Sedan: ["a business visit", "an airport pickup", "a weekend drive to Daman", "a trip with my parents", "a client meeting day", "a drive to Udaipur", "a wedding function in {city}"],
  MUV: ["a family trip with 6 people", "a pilgrimage to Dwarka and Somnath", "a wedding in the family", "a group trip with friends", "a drive to Goa with kids", "a festival trip back home"],
  Luxury: ["a wedding in {city}", "an important client meeting", "our anniversary weekend", "a corporate event", "a special birthday drive", "a pre-wedding shoot"],
  Electric: ["a city commute", "a trip to the airport", "a weekend drive", "testing an electric car before buying one"],
};
const days = ["1 day", "2 days", "3 days", "a weekend", "4 days", "a week", "5 days"];
const fuels = { petrol: "petrol", diesel: "diesel", cng: "CNG", electric: "battery" };

// Each template is a different style of review. {car}, {trip}, {city}, {days}, {mode} are filled per review.
const styles = {
  5: [
    "Booked the {car} in {city} for {trip}. Pickup was quick and the car was spotless. Will book again!",
    "Superb! The {car} was in perfect condition. Took it for {days} and everything went smoothly.",
    "{car} for {days}, no complaints at all. The team in {city} was polite and the invoice matched the quote.",
    "Mast experience yaar. {car} chalane mein maza aa gaya, especially on the highway. Pricing was transparent too.",
    "I was nervous about renting online, but the {car} showed up clean, fuelled and on time. Used it for {trip}.",
    "Honestly the best rental experience I have had. The {car} felt almost new. Support answered my WhatsApp within minutes.",
    "Took the {car} {mode} for {trip}. Smooth ride, strong AC and zero hidden charges. Highly recommended.",
    "Five stars. Simple booking, free cancellation when my plan changed once, and a great {car} the second time round.",
    "Very professional. The {car} came with a full tank and a clear checklist at pickup. Return took 5 minutes.",
    "Rented the {car} for {trip}. The whole family was comfortable and the car drove like a dream. Thank you GoCruze.",
    "Good value for money. {car} for {days} cost exactly what the app showed. Deposit was back in two days.",
    "Pickup in {city} was hassle free. The {car} was clean, the music system worked and the boot fit all our bags.",
    "Loved the {car}! Used it for {trip} and got compliments all day. Will rent from here again.",
    "Great fleet and honest pricing. The {car} handled city traffic and the highway equally well.",
  ],
  4: [
    "Good experience. The {car} was clean and comfortable for {trip}. Pickup took a little longer than I expected.",
    "{car} was nice to drive. Only small issue: fuel was a bit low at pickup, but the team fixed it right away.",
    "Overall happy with the {car}. Booking was easy. Would like more photos of the car in the app.",
    "Decent service in {city}. The {car} ran well for {days}. Return process could be faster.",
    "The {car} was great, support was friendly. Just a small delay at pickup. Would still book again.",
    "Nice car and fair price for {trip}. Slight scratch on the bumper was already noted, so no trouble at return.",
    "Solid rental. {car} for {days} and the AC and brakes were perfect. Four stars only because pickup was late by 20 minutes.",
  ],
  3: [
    "Car was fine but pickup started late and I had to call twice. The {car} itself was clean and drove well.",
    "Average experience. The {car} did the job for {trip}, but return inspection took longer than I expected.",
    "The {car} was okay. Pricing was fair, but I expected quicker support when I asked about the deposit.",
  ],
};

// Optional extra sentence, so reviews differ in length and detail
const extras = {
  5: [
    "The staff explained everything clearly at handover.", "Fuel was full and the interior smelled fresh.",
    "Even the tyres and wipers were in great shape.", "Booking on my phone took about two minutes.", "The Google Maps pin for pickup was exact.",
    "Return was smooth, no arguments about scratches.", "My parents loved the comfort.", "Kids were happy, so I was happy.", "Already booked it again for next month.",
    "Best part: no surprise charges at the end.", "The rate per km was clearly shown before I paid.", "They even reminded me about the return time.",
    "A friend recommended GoCruze and now I see why.", "Wish more rental companies were this honest.",
  ],
  4: [
    "The app could be a little faster to load.", "Parking at the pickup point was a bit tight.", "Would love an option for early morning pickup.",
    "Overall a good value for the price.", "Support was friendly when I called.", "I will definitely use it again.",
  ],
  3: ["I hope they improve the pickup process.", "The car deserved a better experience around it.", "Will give them one more try."],
};

const modeText = { self: "self-drive", driver: "with a driver" };
const fillIn = (text, v) =>
  text.replaceAll("{car}", v.car).replaceAll("{trip}", v.trip).replaceAll("{city}", v.city).replaceAll("{days}", v.days).replaceAll("{mode}", v.mode);
const makeRating = () => {
  const x = rand();
  return x < 0.68 ? 5 : x < 0.92 ? 4 : 3;
};

async function run() {
  await connectDatabase();
  const { Car } = await import("../src/modules/car/car.model.js");
  await import("../src/modules/category/category.model.js");
  await import("../src/modules/location/location.model.js");

  const domainPattern = new RegExp(`@${DOMAIN.replaceAll(".", "\\.")}$`);
  const existing = await User.find({ email: domainPattern }).select("_id");

  if (existing.length && replace) {
    const ids = existing.map((u) => u._id);
    if (!dryRun) {
      const r = await Review.deleteMany({ userId: { $in: ids } });
      await User.deleteMany({ _id: { $in: ids } });
      console.log(`Removed ${existing.length} old sample customers and ${r.deletedCount} reviews.`);
    }
  } else if (existing.length && !force) {
    console.log(`${existing.length} sample reviewers already exist. Nothing added (use --replace to redo them, or --force to add ${COUNT} more).`);
    return;
  }

  // Real cars from the fleet: every review is about a different car, in that car's own city
  const fleet = (await Car.find({}, "displayName year fuel categoryId locationId plans").populate("categoryId", "name").populate("locationId", "name address").lean())
    .sort(() => rand() - 0.5);
  if (!fleet.length) throw new Error("No cars found. Add cars first.");

  const day = 24 * 60 * 60 * 1000;
  const now = Date.now();
  const password = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 8); // nobody can log in as a sample user
  const batch = Date.now().toString(36).slice(-4);
  const usedComments = new Set();
  const people = [];

  for (let i = 0; i < COUNT; i++) {
    const car = fleet[i % fleet.length];
    const city = car.locationId?.address?.city || car.locationId?.name || "the city";
    const category = car.categoryId?.name || "SUV";
    const rating = makeRating();
    const hasDriver = car.plans?.some((plan) => plan.drivingOption === "driver");
    const make = () =>
      fillIn(pick(styles[rating]), {
        car: car.displayName.replace(/^(Maruti Suzuki|Hyundai|Tata|Mahindra|Toyota|Honda|Kia|MG|Land Rover|Mercedes-Benz) /, "$1 "),
        trip: fillIn(pick(tripsByCategory[category] || tripsByCategory.SUV), { city, car: "", trip: "", days: "", mode: "" }),
        city,
        days: pick(days),
        mode: hasDriver && rand() < 0.4 ? modeText.driver : modeText.self,
      });
    const withExtra = () => (rand() < 0.65 ? `${make()} ${pick(extras[rating])}` : make());
    let comment = withExtra();
    for (let tries = 0; usedComments.has(comment) && tries < 30; tries++) comment = withExtra();
    usedComments.add(comment);

    const name = `${pick(first)} ${pick(last)}`;
    people.push({
      name,
      email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}.${batch}${i}@${DOMAIN}`,
      phone: `+9198${String(Math.floor(10000000 + rand() * 89999999))}`,
      rating,
      comment,
      when: new Date(now - Math.floor(rand() * 365 * day) - Math.floor(rand() * day)),
    });
  }

  const average = people.reduce((t, p) => t + p.rating, 0) / people.length;
  console.log(`Prepared ${people.length} reviews, average ${average.toFixed(2)}, ${usedComments.size} different texts`);
  if (dryRun) {
    people.slice(0, 8).forEach((p) => console.log(`- ${p.name} (${p.rating}★): ${p.comment}`));
    return;
  }

  let added = 0;
  for (const p of people) {
    try {
      const user = await User.create({ name: p.name, email: p.email, phone: p.phone, password, isEmailVerified: true, isActive: true });
      await Review.collection.insertOne({
        userId: user._id,
        rating: p.rating,
        comment: p.comment,
        status: "published",
        createdAt: p.when,
        updatedAt: p.when,
        __v: 0,
      });
      added += 1;
    } catch (error) {
      console.log(`Skipped ${p.email}: ${error.message}`);
    }
  }
  console.log(`Added ${added} sample customers with reviews.`);
}

run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
