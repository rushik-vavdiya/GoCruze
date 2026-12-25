import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { Message } from "../src/modules/message/message.model.js";
import { Wedding } from "../src/modules/wedding/wedding.model.js";

const dryRun = process.argv.includes("--dry-run");
if (dryRun) {
  mongoose.set({ autoCreate: false, autoIndex: false });
}

function read(message) {
  const [top, ...noteParts] = message.message.split(/\nNote: /);
  const line = (name) => top.match(new RegExp(`^${name}: (.+)$`, "m"))?.[1].trim() || "";
  const kind = message.topic === "Helicopter wedding" ? "helicopter" : "convoy";
  const [, name, details] = line("Package").match(/^(.*?)(?: \((\d+ cars: .+)\))?$/);
  const [, date, days] = line("Date").match(/^(\d{4}-\d{2}-\d{2})(?:, (\d+) days?)?$/) || [];
  if (!name || !date) {
    return null;
  }
  return {
    _id: message._id,
    kind,
    package: name,
    details: details?.replace(/^\d+ cars: /, "") || "",
    count: Number(kind === "helicopter" ? line("Passengers") : days) || 1,
    date: new Date(`${date}T00:00:00.000Z`),
    city: line("City"),
    place: line(kind === "helicopter" ? "Venue" : "Pickup"),
    name: message.name,
    email: message.email,
    phone: message.phone,
    note: noteParts.join("\nNote: "),
    shownPrice: Number(line("Price shown").replace(/[^\d]/g, "")) || 0,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
  };
}

try {
  await connectDatabase();
  const messages = await Message.find({
    topic: { $in: ["Helicopter wedding", "Wedding convoy"] },
  }).lean();
  let moved = 0;
  let left = 0;
  for (const message of messages) {
    const booking = read(message);
    const valid =
      booking &&
      (await new Wedding(booking).validate().then(
        () => true,
        () => false
      ));
    if (!valid) {
      left++;
      console.log(`Not moved, written differently: ${message._id}`);
      continue;
    }
    if (await Wedding.exists({ _id: booking._id })) {
      continue;
    }
    moved++;
    console.log(
      `${dryRun ? "Would move" : "Moved"}: ${booking.kind}, ${booking.package}, ${booking.date.toISOString().slice(0, 10)}, ${booking.city}`
    );
    if (dryRun) {
      continue;
    }
    await new Wedding(booking).save({ timestamps: false });
    if (!message.replies?.length) {
      await Message.deleteOne({ _id: message._id });
    }
  }
  console.log(
    `${moved} ${dryRun ? "would be moved" : "moved"}, ${left} left in Messages.${dryRun ? " Dry run: nothing was saved." : ""}`
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
