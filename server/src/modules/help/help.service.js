import { ApiError } from "../../utils/ApiError.js";
import { Booking } from "../booking/booking.model.js";
import { roleIn } from "../booking/booking.proof.js";
import * as events from "../notification/notification.events.js";
import { today } from "../work/work.report.js";
import { Help } from "./help.model.js";

async function saveCall(mine, change) {
  const options = { upsert: true, returnDocument: "before" };
  try {
    return await Help.findOneAndUpdate(mine, change, options).lean();
  } catch (error) {
    // Double click
    if (error.code !== 11000) {
      throw error;
    }
    return Help.findOneAndUpdate(mine, change, options).lean();
  }
}

export async function ask(user, bookingId, { kind, text, lat, lng }) {
  const booking = await Booking.findById(bookingId)
    .populate({ path: "carId", select: "displayName" })
    .lean();
  const by = await roleIn(user, booking);
  if (by === "admin") {
    throw new ApiError(403, "The help button is for the customer and the driver");
  }
  if (booking.status !== "confirmed" || today() < booking.startDate) {
    throw new ApiError(409, "The help button works during the trip. Please call our office.", {
      code: "NOT_NOW",
    });
  }

  const mine = { bookingId, userId: user._id, open: true };
  const change = { $set: { by, kind, text: text || "", lat: lat ?? null, lng: lng ?? null } };
  const before = await saveCall(mine, change);

  if (!before || before.kind !== kind || before.text !== (text || "")) {
    events.helpAsked(booking, { by, kind, text: text || "" }, user);
  }
  return Help.findOne(mine).lean();
}

export async function ofBooking(user, bookingId) {
  const booking = await Booking.findById(bookingId).lean();
  const role = await roleIn(user, booking);

  const filter = { bookingId };
  if (role !== "admin") {
    filter.userId = user._id;
  }

  return Help.find(filter)
    .sort({ createdAt: -1 })
    .limit(20)
    .populate({ path: "userId", select: "name phone" })
    .lean();
}

export function listOpen() {
  return Help.find({ open: true })
    .sort({ createdAt: 1 })
    .limit(50)
    .populate([
      { path: "userId", select: "name phone" },
      {
        path: "bookingId",
        select: "carId",
        populate: { path: "carId", select: "displayName registration" },
      },
    ])
    .lean();
}

export async function solve(id, { answer }) {
  const help = await Help.findOneAndUpdate(
    { _id: id, open: true },
    { $set: { open: false, answer: answer || "", solvedAt: new Date() } },
    { returnDocument: "after" }
  ).lean();
  if (!help) {
    throw new ApiError(409, "This is already solved");
  }
  events.helpSolved(help);
}
