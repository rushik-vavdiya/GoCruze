// Adds sample bookings with status "confirmed" and "completed".
//
// Confirmed bookings use upcoming dates.
// Completed bookings use past dates. Completed per-km bookings also get
// start and end odometer readings, kilometres driven and the final price.
//
// Bookings use the customers and cars already in the database.
// Dates that clash with another booking of the same car are skipped.
//
// Safe to run again: sample bookings added by this script are marked,
// and a second run does not add them again.
//
//   npm run add-bookings
//   npm run add-bookings -- --dry-run    (show the bookings without saving)
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { Booking } from "../src/modules/booking/booking.model.js";
import { Car } from "../src/modules/car/car.model.js";
import { User } from "../src/modules/user/user.model.js";
import { perKmPrice } from "../src/modules/booking/booking.service.js";

const dryRun = process.argv.includes("--dry-run");
const MARKER = "[sample-booking]";
const DAY = 24 * 60 * 60 * 1000;
const rupees = (paise) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;

const today = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
const dayFromToday = (offset) => new Date(today.getTime() + offset * DAY);
const dateText = (date) => date.toISOString().slice(0, 10);

// offset = days from today. Negative offsets are in the past.
const samples = [
  { status: "completed", start: -40, days: 3, pricingType: "daily", drivingOption: "self", note: "Weekend trip" },
  { status: "completed", start: -32, days: 2, pricingType: "perKm", drivingOption: "self", estimatedKm: 180, actualKm: 214, note: "City trip" },
  { status: "completed", start: -25, days: 4, pricingType: "daily", drivingOption: "driver", note: "Family trip with driver" },
  { status: "completed", start: -18, days: 1, pricingType: "perKm", drivingOption: "self", estimatedKm: 60, actualKm: 48, note: "Airport drop" },
  { status: "completed", start: -12, days: 5, pricingType: "daily", drivingOption: "self", note: "Holiday trip" },
  { status: "completed", start: -7, days: 2, pricingType: "perKm", drivingOption: "driver", estimatedKm: 120, actualKm: 135, note: "Business trip with driver" },
  { status: "confirmed", start: 2, days: 2, pricingType: "daily", drivingOption: "self", note: "Upcoming weekend booking" },
  { status: "confirmed", start: 5, days: 3, pricingType: "perKm", drivingOption: "self", estimatedKm: 150, note: "Upcoming per-km booking" },
  { status: "confirmed", start: 9, days: 4, pricingType: "daily", drivingOption: "driver", note: "Upcoming booking with driver" },
  { status: "confirmed", start: 14, days: 1, pricingType: "perKm", drivingOption: "self", estimatedKm: 80, note: "Upcoming day trip" },
  { status: "confirmed", start: 18, days: 6, pricingType: "daily", drivingOption: "self", note: "Upcoming long booking" },
  { status: "confirmed", start: 25, days: 2, pricingType: "perKm", drivingOption: "driver", estimatedKm: 100, note: "Upcoming per-km booking with driver" },
];

function findPlan(car, sample) {
  const active = car.plans.filter((plan) => plan.isActive);
  return (
    active.find((plan) => plan.pricingType === sample.pricingType && plan.drivingOption === sample.drivingOption) ||
    active.find((plan) => plan.pricingType === sample.pricingType) ||
    active[0]
  );
}

function buildBooking(sample, user, car, plan) {
  const startDate = dayFromToday(sample.start);
  const endDate = dayFromToday(sample.start + sample.days - 1);
  const allowance = plan.allowancePaise || 0;
  const estimatedKm = plan.pricingType === "perKm" ? sample.estimatedKm || 0 : 0;
  const minimumBlockPaise = plan.pricingType === "perKm" ? plan.minimumBlockPaise || plan.ratePaise : 0;

  const priceDetails = {
    ratePaise: plan.ratePaise,
    minimumBlockPaise,
    allowancePaise: allowance,
    days: sample.days,
  };

  const estimatedPaise =
    plan.pricingType === "daily"
      ? sample.days * (plan.ratePaise + allowance)
      : perKmPrice(priceDetails, estimatedKm).total;

  const booking = {
    userId: user._id,
    carId: car._id,
    startDate,
    endDate,
    days: sample.days,
    drivingOption: plan.drivingOption,
    pricingType: plan.pricingType,
    ratePaise: plan.ratePaise,
    estimatedPaise,
    estimatedKm,
    minimumBlockPaise,
    allowancePaise: allowance,
    status: sample.status,
    note: `${sample.note} ${MARKER}`,
  };

  if (sample.status === "completed") {
    booking.tripStartedAt = startDate;
    booking.tripEndedAt = new Date(endDate.getTime() + 18 * 60 * 60 * 1000);
    booking.finalPaise = estimatedPaise;
    booking.tripNote = "Trip completed";

    if (plan.pricingType === "perKm") {
      const actualKm = sample.actualKm ?? estimatedKm;
      booking.startOdometer = 12000 + Math.abs(sample.start) * 37;
      booking.endOdometer = booking.startOdometer + actualKm;
      booking.actualKm = actualKm;
      booking.finalPaise = perKmPrice(priceDetails, actualKm).total;
    }
  }

  return booking;
}

async function hasClash(carId, startDate, endDate, planned) {
  const saved = await Booking.exists({
    carId,
    status: { $ne: "cancelled" },
    startDate: { $lte: endDate },
    endDate: { $gte: startDate },
  });
  if (saved) return true;
  return planned.some(
    (booking) =>
      String(booking.carId) === String(carId) &&
      booking.startDate <= endDate &&
      booking.endDate >= startDate
  );
}

async function addBookingData() {
  await connectDatabase();

  const alreadyAdded = await Booking.countDocuments({ note: { $regex: "\\[sample-booking\\]" } });
  if (alreadyAdded > 0) {
    console.log(`Sample bookings already exist (${alreadyAdded}). Nothing was added.`);
    await mongoose.disconnect();
    return;
  }

  const users = await User.find({ role: "user", isActive: true }).sort({ createdAt: 1 });
  const cars = await Car.find({ availability: "available" }).sort({ createdAt: 1 });

  if (!users.length || !cars.length) {
    console.log("Need at least one active customer and one available car before adding bookings.");
    await mongoose.disconnect();
    return;
  }

  const planned = [];
  let carIndex = 0;

  for (const [index, sample] of samples.entries()) {
    const user = users[index % users.length];
    let booking = null;

    // Try each car until one has a price plan and free dates.
    for (let attempt = 0; attempt < cars.length; attempt++) {
      const car = cars[(carIndex + attempt) % cars.length];
      const plan = findPlan(car, sample);
      if (!plan) continue;

      const candidate = buildBooking(sample, user, car, plan);
      if (await hasClash(car._id, candidate.startDate, candidate.endDate, planned)) continue;

      booking = { ...candidate, carName: car.displayName, userName: user.name };
      carIndex = (carIndex + attempt + 1) % cars.length;
      break;
    }

    if (!booking) {
      console.log(`Skipped ${sample.status} booking on ${dateText(dayFromToday(sample.start))}: no car has free dates`);
      continue;
    }
    planned.push(booking);
  }

  for (const booking of planned) {
    const { carName, userName, ...data } = booking;
    const price = data.finalPaise ?? data.estimatedPaise;
    const km = data.pricingType === "perKm" && data.actualKm != null ? `, ${data.actualKm} km` : "";
    console.log(
      `${dryRun ? "Would add" : "Add"} ${data.status.padEnd(9)} ${dateText(data.startDate)} to ${dateText(data.endDate)}  ${carName}  ${userName}  ${data.pricingType}${km}  ${rupees(price)}`
    );
  }

  if (!dryRun && planned.length) {
    await Booking.insertMany(planned.map(({ carName, userName, ...data }) => data));
  }

  const confirmed = planned.filter((booking) => booking.status === "confirmed").length;
  const completed = planned.filter((booking) => booking.status === "completed").length;
  console.log(`\n${dryRun ? "Bookings that would be added" : "Bookings added"}: ${planned.length} (confirmed: ${confirmed}, completed: ${completed})`);

  await mongoose.disconnect();
}

addBookingData().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect();
  process.exit(1);
});
