import { ApiError } from "../../utils/ApiError.js";
import { Booking } from "../booking/booking.model.js";
import { roleIn } from "../booking/booking.proof.js";
import { comesToday, stepped } from "../booking/booking.state.js";
import * as events from "../notification/notification.events.js";
import { today } from "../work/work.report.js";
import { Where } from "./where.model.js";

async function open(user, id) {
  const booking = await Booking.findById(id).lean();
  const who = await roleIn(user, booking);
  const now = today();
  const live =
    (comesToday(booking) ||
      (booking.status === "confirmed" &&
        booking.drivingOption === "driver" &&
        !booking.finishAskedAt)) &&
    now >= booking.startDate &&
    now <= booking.endDate;
  return { booking, who, live };
}

function positionOf(rows, name) {
  const row = rows.find((item) => item.who === name);
  if (!row || row.lat === null) {
    return null;
  }
  return { lat: row.lat, lng: row.lng, accuracy: row.accuracy, at: row.at };
}

async function show(id, who, live) {
  let rows = [];
  if (live) {
    rows = await Where.find({ bookingId: id }).lean();
  }

  return {
    now: new Date(),
    live,
    me: who,
    customer: positionOf(rows, "customer"),
    driver: positionOf(rows, "driver"),
    hereAt: rows.find((r) => r.who === "driver")?.hereAt || null,
  };
}

export async function look(user, id) {
  const { who, live } = await open(user, id);
  return show(id, who, live);
}

async function mine(user, id) {
  const found = await open(user, id);
  if (found.who === "admin") {
    throw new ApiError(403, "Only the customer and the driver share where they are");
  }
  if (!found.live) {
    throw new ApiError(409, "You can share your location on the days of the trip", {
      code: "NOT_NOW",
    });
  }
  return found;
}

async function put(filter, change) {
  const options = { upsert: true, returnDocument: "before" };
  try {
    return await Where.findOneAndUpdate(filter, change, options).lean();
  } catch (error) {
    // Double click
    if (error.code !== 11000) {
      throw error;
    }
    return Where.findOneAndUpdate(filter, change, options).lean();
  }
}

function wish(id, on) {
  return Booking.updateOne({ _id: id }, { $set: { shareLocation: on } });
}

export async function plan(user, id, { on }) {
  const { booking, who, live } = await open(user, id);
  if (who !== "customer") {
    throw new ApiError(403, "Only the customer can choose this");
  }
  if (!on) {
    return stop(user, id);
  }
  if (
    booking.status !== "confirmed" ||
    !(booking.drivingOption === "driver" || (stepped(booking) && !booking.tripStartedAt)) ||
    booking.finishAskedAt ||
    booking.endDate < today()
  ) {
    throw new ApiError(409, "You can share your location only for a coming trip", {
      code: "NOT_NOW",
    });
  }
  await wish(id, true);
  return show(id, who, live);
}

export async function share(user, id, { lat, lng, accuracy }) {
  const { booking, who } = await mine(user, id);
  const before = await put(
    { bookingId: id, who },
    { $set: { lat, lng, accuracy: accuracy ?? null, at: new Date() } }
  );
  if (!before || before.lat === null) {
    events.locationShared(booking, who);
    if (who === "customer") {
      await wish(id, true);
    }
  }
  return show(id, who, true);
}

export async function stop(user, id) {
  const { who, live } = await open(user, id);
  if (who === "admin") {
    throw new ApiError(403, "Only the customer and the driver can stop it");
  }
  await Where.updateOne({ bookingId: id, who }, { $set: { lat: null, lng: null, accuracy: null } });
  if (who === "customer") {
    await wish(id, false);
  }
  return show(id, who, live);
}

export async function here(user, id) {
  const { booking, who } = await mine(user, id);
  if (who !== "driver") {
    throw new ApiError(403, "Only the driver can say this");
  }
  const before = await put(
    { bookingId: id, who },
    { $set: { hereAt: new Date(), at: new Date() } }
  );
  if (!before?.hereAt || Date.now() - before.hereAt > 5 * 60000) {
    events.driverIsHere(booking);
  }
  return show(id, who, true);
}
