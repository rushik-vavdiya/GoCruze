import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { Trip } from "../src/modules/trip/trip.model.js";
import { trips } from "./seed-data/trips.js";

const dryRun = process.argv.includes("--dry-run");
const update = process.argv.includes("--update");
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
      if (old.maxMembers > trip.maxMembers || old.bookedMembers > trip.maxMembers) {
        trip.maxMembers = Math.max(trip.maxMembers, old.bookedMembers);
      }
      old.set(trip);
      await old.save();
    } else {
      await Trip.create(trip);
    }
  }
  console.log(`${dryRun ? "Would " : ""}${old ? "update" : "add"}: ${trip.title}`);
  changed += 1;
}
console.log(`${dryRun ? "Dry run: " : ""}${changed} trip(s) ${dryRun ? "would be " : ""}changed.`);
await mongoose.disconnect();
