import { ApiError } from "../../utils/ApiError.js";
import { deleteImages } from "../upload/upload.service.js";
import * as events from "../notification/notification.events.js";
import { Booking } from "./booking.model.js";
import { matchOf, openBills } from "./booking.match.js";
import { startPhotos, startWaits, stepped } from "./booking.state.js";
import { amountDue, amountPaid, finalKnown, getOne } from "./booking.service.js";

function changed() {
  return new ApiError(409, "This was just changed. Please look again.");
}
function rupees(paise) {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

export async function startPhotoCame(id, by) {
  const booking = await getOne(id);
  if (startWaits(booking)) {
    events.startToCheck(booking);
  } else if (by === "driver" && !startPhotos(booking).customer) {
    events.customerPhotoWanted(booking);
  }
}

async function allowStart(booking, id, driver, customer) {
  if (!driver || !customer) {
    let missing = "driver";
    if (driver) {
      missing = "customer";
    }
    throw new ApiError(409, `The ${missing} did not send the start photo yet`, {
      code: "PHOTOS_MISSING",
    });
  }
  if (driver.askNew || customer.askNew) {
    throw new ApiError(409, "You asked for a clearer photo. Please wait for it.", {
      code: "PHOTOS_MISSING",
    });
  }

  const match = matchOf(booking);
  const at = new Date();
  const changes = { startOkAt: at, startNote: "" };
  if (match?.state === "check") {
    changes.proofCheck = { key: match.key, note: "Checked before the start", at };
  }

  const saved = await Booking.updateOne(
    { _id: id, updatedAt: booking.updatedAt },
    { $set: changes }
  );
  if (!saved.modifiedCount) {
    throw changed();
  }
  events.startAllowed(await getOne(id));
  return getOne(id);
}

async function refuseStart(booking, id, photos, who, note) {
  const sides = [
    ["driver", photos.driver],
    ["customer", photos.customer],
  ];
  const gone = sides.filter(([name, photo]) => photo && (who === "both" || who === name));
  if (!gone.length) {
    throw new ApiError(409, "This photo is not there yet", { code: "PHOTOS_MISSING" });
  }

  const names = gone.map(([name]) => name);
  const saved = await Booking.updateOne(
    { _id: id, updatedAt: booking.updatedAt },
    {
      $pull: { proofs: { when: "start", by: { $in: names } } },
      $set: { startNote: note || "", startNoteFor: names },
    }
  );
  if (!saved.modifiedCount) {
    throw changed();
  }
  events.startRefused(await getOne(id), names);

  const images = [];
  for (const [, photo] of gone) {
    images.push(photo.image, ...(photo.old || []));
  }
  await deleteImages(images);
  return getOne(id);
}

export async function checkStart(id, { ok, who, note }) {
  const booking = await Booking.findById(id).lean();
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (booking.status !== "confirmed" || booking.tripStartedAt || booking.startOkAt) {
    throw new ApiError(409, "There is no start to check now", { code: "NOT_NOW" });
  }

  const photos = startPhotos(booking);
  if (ok) {
    return allowStart(booking, id, photos.driver, photos.customer);
  }
  return refuseStart(booking, id, photos, who, note);
}

function checkSteps(b) {
  const carChecked = !!b.carCheck?.at;
  const customerAgrees = b.carAnswer?.agree === true;

  if (!stepped(b)) {
    return [
      { key: "check", done: carChecked, text: "The driver says how the car is" },
      { key: "answer", done: customerAgrees, text: "The customer agrees with it" },
    ];
  }

  const steps = [{ key: "check", done: carChecked, text: "You checked the car and the meter" }];
  if (b.carCheck && !b.carCheck.ok) {
    steps.push({
      key: "answer",
      done: customerAgrees,
      text: "The customer agrees with the problem",
    });
  }
  return steps;
}

export function ridesTodo(b) {
  const left = amountDue(b) - amountPaid(b);
  const bills = openBills(b).length;

  let fuelText = "All fuel bills are answered";
  if (bills === 1) {
    fuelText = "Answer one fuel bill";
  } else if (bills) {
    fuelText = `Answer ${bills} fuel bills`;
  }

  let moneyText = "The bill is paid";
  if (left > 0) {
    moneyText = `The customer still pays ${rupees(left)}`;
  }

  return [
    ...checkSteps(b),
    { key: "return", done: !!b.returnedOn, text: "The car is back at the office" },
    { key: "fuel", done: !bills, text: fuelText },
    { key: "money", done: finalKnown(b) && left <= 0, text: moneyText },
  ];
}

export async function saveCarCheck(id, { ok, note }) {
  const saved = await Booking.updateOne(
    { _id: id, status: "confirmed", agreedAt: { $ne: null } },
    { $set: { carCheck: { ok, note: note || "", at: new Date() }, carAnswer: null } }
  );
  if (!saved.matchedCount) {
    throw new ApiError(
      409,
      "You can do this after the customer and the office agree that the trip is finished",
      { code: "NOT_NOW" }
    );
  }
  events.carChecked(await getOne(id));
}

export async function answerCar(user, id, { agree, note }) {
  const booking = await Booking.findById(id).lean();
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (String(booking.userId) !== String(user._id)) {
    throw new ApiError(403, "This is not your booking");
  }
  if (booking.status !== "confirmed" || !booking.carCheck?.at) {
    throw new ApiError(409, "The car is not checked yet", { code: "NOT_NOW" });
  }
  const saved = await Booking.updateOne(
    { _id: id, status: "confirmed", "carCheck.at": booking.carCheck.at },
    { $set: { carAnswer: { agree, note: note || "", at: new Date() } } }
  );
  if (!saved.matchedCount) {
    throw changed();
  }
  events.carAnswered(await getOne(id));
}

export async function completeRide(id) {
  const booking = await Booking.findById(id).lean();
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (booking.status !== "confirmed" || !booking.agreedAt) {
    let message = "First the customer and you have to agree that the trip is finished";
    if (booking.status === "confirmed" && stepped(booking)) {
      message = "First check the car and the meter";
    }
    throw new ApiError(409, message, { code: "NOT_NOW" });
  }

  const open = ridesTodo(booking).find((step) => !step.done);
  if (open) {
    throw new ApiError(409, `Not finished yet: ${open.text}`, { code: "STEPS_OPEN" });
  }

  const done = await Booking.updateOne(
    { _id: id, status: "confirmed", updatedAt: booking.updatedAt },
    { $set: { status: "completed", keyAt: new Date(), finishedByDriver: true, finishNote: "" } }
  );
  if (!done.modifiedCount) {
    throw changed();
  }

  const complete = await getOne(id);
  events.carStatusChanged(complete);
  events.tripFinished(complete);
  return complete;
}
