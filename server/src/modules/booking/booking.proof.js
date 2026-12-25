import { createHash } from "node:crypto";
import mongoose from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { ROLES } from "../../config/roles.js";
import { Driver } from "../driver/driver.model.js";
import { deleteImages, uploadImage } from "../upload/upload.service.js";
import * as events from "../notification/notification.events.js";
import { DAY, today } from "../work/work.report.js";
import { fuelOpen, lastDay, stepped } from "./booking.state.js";
import { matchOf, needsBoth, otherBill, sameBill } from "./booking.match.js";
import { startPhotoCame } from "./booking.ride.js";
import { Booking } from "./booking.model.js";
import { amountDue, amountPaid, finalKnown, getOne } from "./booking.service.js";

const MAX_BILLS = 30;

export async function roleIn(user, booking) {
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (user.role === ROLES.ADMIN) {
    return "admin";
  }
  if (String(booking.userId) === String(user._id)) {
    return "customer";
  }
  const ours = booking.driverId || booking.deliverId;
  if (ours && (await Driver.exists({ _id: ours, userId: user._id, verification: "verified" }))) {
    return "driver";
  }
  throw new ApiError(403, "This is not your booking");
}

async function photoWasUsed(hash) {
  return Booking.exists({
    $or: [
      { "proofs.hash": hash },
      { "proofs.old.hash": hash },
      { "fuel.old.hash": hash },
      { fuel: { $elemMatch: { hash, status: { $ne: "rejected" } } } },
    ],
  });
}

export async function savePhoto(file, name) {
  if (!file) {
    throw new ApiError(400, "Add a photo", {
      code: "PHOTO_NEEDED",
      errors: [{ field: "image", message: "Add a photo" }],
    });
  }

  const hash = createHash("sha256").update(file.buffer).digest("hex");
  if (await photoWasUsed(hash)) {
    throw new ApiError(409, "This photo was already used. Please take a new one.", {
      code: "PHOTO_USED",
      errors: [{ field: "image", message: "This photo was already used" }],
    });
  }

  const image = await uploadImage(file, name, "uploads");
  return { ...image, hash };
}

export function photoFields({ hash, ...image }) {
  return { image, hash };
}

export async function checkMatch(id) {
  const booking = await Booking.findById(id).lean();
  if (!booking) {
    return;
  }
  const match = matchOf(booking);
  if (match?.state !== "check") {
    return;
  }

  // Tell once
  const news = await Booking.updateOne(
    { _id: id, proofTold: { $ne: match.key } },
    { $set: { proofTold: match.key } },
    { timestamps: false }
  );
  if (news.modifiedCount) {
    const wrongLines = match.lines.filter((line) => line.ok === false);
    events.proofWrong(await getOne(id), wrongLines.at(-1).text);
  }
}

export async function confirmMatch(id, { note }) {
  const booking = await Booking.findById(id).lean();
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  const match = matchOf(booking);
  if (match?.state !== "check") {
    throw new ApiError(409, "There is nothing to check now");
  }
  await Booking.updateOne(
    { _id: id },
    { $set: { proofCheck: { key: match.key, note: note || "", at: new Date() } } }
  );
}

async function withPhoto(file, name, save) {
  const image = await savePhoto(file, name);
  let done = false;
  try {
    done = await save(image);
  } finally {
    if (!done) {
      await deleteImages([image]);
    }
  }
  return done;
}

function photoList({ what, key }) {
  if (what === "fuel") {
    return {
      list: "fuel",
      isSame: (f) => String(f._id) === key,
      whereOf: (f) => ({ _id: f._id, status: "pending" }),
    };
  }
  return {
    list: "proofs",
    isSame: (p) => new Date(p.at).toISOString() === key,
    whereOf: (p) => ({ by: p.by, at: p.at }),
  };
}
function findPhoto(booking, body) {
  const { list, isSame, whereOf } = photoList(body);
  const found = (booking?.[list] || []).find(isSame);
  if (!found) {
    throw new ApiError(404, "This photo was not found");
  }
  return { list, found, where: whereOf(found) };
}

export async function askPhoto(id, body) {
  const booking = await Booking.findById(id).lean();
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  const { list, found, where } = findPhoto(booking, body);
  if (found.by === "office") {
    throw new ApiError(409, "This is your own photo. Check the car again to change it.");
  }
  if (booking.status === "cancelled") {
    throw new ApiError(409, "This booking is cancelled");
  }
  const asked = await Booking.updateOne(
    { _id: id, [list]: { $elemMatch: { ...where, askNew: { $ne: true } } } },
    { $set: { [`${list}.$.askNew`]: true } }
  );
  if (!asked.modifiedCount) {
    throw new ApiError(409, "You already asked for a new photo, or this bill is answered");
  }
  events.photoWanted(await getOne(id), { ...found, what: body.what });
}

async function replacePhoto(id, list, where, oldPhoto, image) {
  const now = photoFields(image);
  const result = await Booking.updateOne(
    {
      _id: id,
      status: { $ne: "cancelled" },
      [list]: { $elemMatch: { ...where, askNew: true } },
    },
    {
      $set: {
        [`${list}.$.image`]: now.image,
        [`${list}.$.hash`]: now.hash,
        [`${list}.$.askNew`]: false,
      },
      $push: { [`${list}.$.old`]: { ...oldPhoto.image, hash: oldPhoto.hash, at: new Date() } },
    }
  );
  return result.modifiedCount > 0;
}

export async function newPhoto(user, id, body, file) {
  const booking = await Booking.findById(id).select("+proofs.hash +fuel.hash").lean();
  const by = await roleIn(user, booking);
  const { list, found, where } = findPhoto(booking, body);

  const otherDriver =
    list === "fuel" && by === "driver" && String(found.driverId) !== String(booking.driverId);
  if (found.by !== by || otherDriver) {
    throw new ApiError(403, "This is not your photo");
  }
  if (!found.askNew) {
    throw new ApiError(409, "Nobody asked for a new photo", { code: "NOT_ASKED" });
  }

  const saved = await withPhoto(file, `new-${list}-${by}-${id}`, (image) =>
    replacePhoto(id, list, where, found, image)
  );
  if (!saved) {
    throw new ApiError(409, "This was just changed. Please look again.");
  }
  events.photoCame(await getOne(id), { ...found, what: body.what });
}

function checkMeterTime(booking, end) {
  const now = today();
  if (booking.status === "cancelled" || now < booking.startDate) {
    throw new ApiError(409, "You can add this on the day your trip starts", { code: "NOT_NOW" });
  }

  let tooLate = booking.status !== "confirmed" || now > booking.endDate;
  if (end) {
    tooLate = now > lastDay(booking) + DAY;
  }
  if (tooLate) {
    throw new ApiError(409, "It is too late to add this photo", { code: "NOT_NOW" });
  }

  if (end && booking.drivingOption === "driver" && !booking.tripStartedAt) {
    throw new ApiError(409, "The ride did not start yet. Add the end photo when you arrive.", {
      code: "NOT_NOW",
    });
  }
}

export async function addMeter(user, id, { when, km }, file) {
  const booking = await Booking.findById(id).lean();
  if ((await roleIn(user, booking)) !== "customer") {
    throw new ApiError(403, "Only the customer adds this photo");
  }
  if (stepped(booking)) {
    throw new ApiError(
      409,
      "The meter is written down when you get the car and when you bring it back",
      { code: "STEP_BY_STEP" }
    );
  }

  const end = when === "end";
  checkMeterTime(booking, end);

  const mine = (booking.proofs || []).filter((p) => p.by === "customer");
  const first = mine.find((p) => p.when === "start");
  if (mine.some((p) => p.when === when)) {
    throw new ApiError(409, "You have already added this photo", { code: "ALREADY_ADDED" });
  }
  if (end && first && km < first.km) {
    throw new ApiError(400, `At the start you wrote ${first.km} km, it cannot be lower now`, {
      errors: [{ field: "km", message: "Lower than at the start" }],
    });
  }
  if (!end && mine.length) {
    throw new ApiError(409, "You have already added the meter at the end", {
      code: "ALREADY_ADDED",
    });
  }

  const saved = await withPhoto(file, `meter-customer-${when}-${id}`, async (image) => {
    const proof = { by: "customer", when, km, ...photoFields(image), at: new Date() };
    const result = await Booking.updateOne(
      { _id: id, proofs: { $not: { $elemMatch: { by: "customer", when } } } },
      { $push: { proofs: proof } }
    );
    return result.modifiedCount > 0;
  });
  if (!saved) {
    throw new ApiError(409, "You have already added this photo", { code: "ALREADY_ADDED" });
  }

  await checkMatch(id);
  if (!end && booking.drivingOption === "driver" && !booking.tripStartedAt) {
    await startPhotoCame(id, "customer");
  }
}

function checkFuelAllowed(booking, by) {
  if (by === "admin") {
    throw new ApiError(403, "The customer or the driver adds the bill");
  }
  if (by === "driver" && !booking.driverId) {
    throw new ApiError(409, "The customer drives this car. Please call the office about fuel.", {
      code: "NOT_NOW",
    });
  }
  if (booking.status === "cancelled") {
    throw new ApiError(409, "This booking is cancelled");
  }
  if (stepped(booking) && !booking.tripStartedAt) {
    throw new ApiError(409, "You can add fuel bills when you have the car", { code: "NOT_NOW" });
  }
  if (today() < booking.startDate) {
    throw new ApiError(409, "You can add fuel bills from the day the trip starts", {
      code: "NOT_NOW",
    });
  }
  if (!fuelOpen(booking)) {
    throw new ApiError(409, "It is too late to add a bill. Please call the office.", {
      code: "NOT_NOW",
    });
  }
}

// Partner bill
function findPartnerBill(booking, by, pair, fuel, amountPaise) {
  const waiting = (booking.fuel || []).filter(
    (f) => f.by !== by && f.status === "pending" && needsBoth(booking, f) && !otherBill(booking, f)
  );
  if (pair) {
    return waiting.find((f) => String(f.pair) === pair);
  }
  return waiting.find((f) => sameBill(f, { fuel, amountPaise }));
}

async function saveBill(id, bill, first, image) {
  const filter = {
    _id: id,
    status: { $ne: "cancelled" },
    [`fuel.${MAX_BILLS - 1}`]: { $exists: false },
  };
  if (first) {
    filter.$and = [
      { fuel: { $elemMatch: { _id: first._id, status: "pending" } } },
      { fuel: { $not: { $elemMatch: { pair: first.pair, by: bill.by } } } },
    ];
  }

  const result = await Booking.updateOne(filter, {
    $push: { fuel: { ...bill, ...photoFields(image) } },
  });
  return result.modifiedCount > 0;
}

export async function addFuel(user, id, { fuel, amount, km, note, want, pair }, file) {
  const booking = await Booking.findById(id).lean();
  const by = await roleIn(user, booking);
  checkFuelAllowed(booking, by);

  const amountPaise = Math.round(amount * 100);
  const first = findPartnerBill(booking, by, pair, fuel, amountPaise);
  if (pair && !first) {
    throw new ApiError(409, "This bill does not wait for your photo any more", { code: "NOT_NOW" });
  }

  const _id = new mongoose.Types.ObjectId();
  const bill = { _id, pair: first?.pair || _id, by };
  if (by === "driver") {
    bill.driverId = booking.driverId;
  }
  let wanted = null;
  if (by === "customer") {
    wanted = want || null;
  }
  Object.assign(bill, {
    fuel,
    amountPaise,
    km: km ?? null,
    note: note || "",
    want: wanted,
    at: new Date(),
  });

  const saved = await withPhoto(file, `fuel-${by}-${id}`, (image) =>
    saveBill(id, bill, first, image)
  );
  if (!saved && first) {
    throw new ApiError(409, "This was just changed. Please look again.");
  }
  if (!saved) {
    throw new ApiError(409, "No more bills can be added. Please call the office.");
  }

  events.fuelAdded(await getOne(id), bill, {
    other: first,
    both: needsBoth(booking, bill),
    same: !!first && sameBill(first, bill),
  });
  await checkMatch(id);
}

function findBill(booking, fuelId) {
  const bill = (booking?.fuel || []).find((f) => String(f._id) === String(fuelId));
  if (!bill) {
    throw new ApiError(404, "This bill was not found");
  }
  return bill;
}

export async function removeFuel(user, id, fuelId) {
  const booking = await Booking.findById(id).lean();
  const by = await roleIn(user, booking);
  const bill = findBill(booking, fuelId);

  let own = bill.by === by;
  if (own && by === "driver") {
    own = String(bill.driverId) === String(booking.driverId);
  }
  if (!own) {
    throw new ApiError(403, "This is not your bill");
  }
  if (otherBill(booking, bill) && bill.status === "pending") {
    throw new ApiError(409, "Both photos are there. The office compares them now.", {
      code: "BOTH_THERE",
    });
  }

  const conditions = [{ fuel: { $elemMatch: { _id: bill._id, status: "pending" } } }];
  if (bill.pair) {
    conditions.push({
      fuel: { $not: { $elemMatch: { pair: bill.pair, _id: { $ne: bill._id } } } },
    });
  }

  const gone = await Booking.updateOne(
    { _id: id, $and: conditions },
    { $pull: { fuel: { _id: bill._id } } }
  );
  if (!gone.modifiedCount) {
    throw new ApiError(409, "The office has already answered this bill", { code: "ANSWERED" });
  }
  await deleteImages([bill.image]);
}

function checkPayBill(booking, bill, other, use, sure) {
  if (bill.pair && bill.by === "driver") {
    throw new ApiError(409, "The customer pays the fuel, and has not sent this bill yet", {
      code: "NEED_BOTH",
    });
  }
  if (use === "driver" && !other) {
    throw new ApiError(409, "The driver has not sent this bill", { code: "NEED_BOTH" });
  }
  if (sure || !needsBoth(booking, bill)) {
    return;
  }
  if (!other) {
    throw new ApiError(409, "The photo of the driver is missing", { code: "NEED_BOTH" });
  }
  if (!sameBill(bill, other)) {
    throw new ApiError(409, "The two bills are not the same. Choose the right amount.", {
      code: "NOT_SAME",
    });
  }
}

function checkRentAnswer(booking, bill, amountPaise) {
  if (bill.by !== "customer") {
    throw new ApiError(400, "The driver does not pay the rent. Choose salary, cash or online.");
  }
  if (booking.status === "cancelled") {
    throw new ApiError(409, "This booking is cancelled. Give the money back instead.");
  }
  if (finalKnown(booking) && amountPaise > amountDue(booking) - amountPaid(booking)) {
    throw new ApiError(
      409,
      "The customer has less than this left to pay. Give the money back instead.",
      { code: "MORE_THAN_RENT" }
    );
  }
}

function undoFields(bill) {
  const fields = { status: "pending", settle: null, answer: "", answeredAt: null };
  if (bill.wrotePaise) {
    Object.assign(fields, { amountPaise: bill.wrotePaise, wrotePaise: null });
  }
  return fields;
}

function answerFields(bill, answer, note, amountPaise) {
  let status = "approved";
  let settle = answer;
  if (answer === "reject") {
    status = "rejected";
    settle = null;
  }

  const fields = {
    status,
    settle,
    answer: note || "",
    answeredAt: new Date(),
    askNew: false,
  };
  if (amountPaise !== bill.amountPaise) {
    Object.assign(fields, { amountPaise, wrotePaise: bill.amountPaise });
  }
  return fields;
}

export async function answerFuel(id, fuelId, { answer, note, use, sure }) {
  const booking = await Booking.findById(id).lean();
  const asked = findBill(booking, fuelId);
  const pay = !["reject", "undo"].includes(answer);
  const undo = answer === "undo";

  // Customer first
  let bill = asked;
  if (asked.by === "driver" && otherBill(booking, asked)) {
    bill = otherBill(booking, asked);
  }
  const other = otherBill(booking, bill);

  if (pay) {
    checkPayBill(booking, bill, other, use, sure);
  }

  let amountPaise = bill.amountPaise;
  if (pay && use === "driver") {
    amountPaise = other.amountPaise;
  }

  if (answer === "rent") {
    checkRentAnswer(booking, bill, amountPaise);
  }
  if (answer === "salary" && bill.by !== "driver") {
    throw new ApiError(400, "Only a driver has a salary");
  }

  if (undo && bill.status === "pending") {
    throw new ApiError(409, "This bill has no answer yet", { code: "ANSWERED" });
  }
  if (!undo && bill.status !== "pending") {
    throw new ApiError(409, "This bill is already answered", { code: "ANSWERED" });
  }

  let set = undoFields(bill);
  if (!undo) {
    set = answerFields(bill, answer, note, amountPaise);
  }

  const changes = {};
  for (const [key, value] of Object.entries(set)) {
    changes[`fuel.$[mine].${key}`] = value;
  }
  const arrayFilters = [{ "mine._id": bill._id }];
  if (other) {
    const shared = {
      status: set.status,
      answer: set.answer,
      answeredAt: set.answeredAt,
      askNew: false,
    };
    for (const [key, value] of Object.entries(shared)) {
      changes[`fuel.$[other].${key}`] = value;
    }
    arrayFilters.push({ "other._id": other._id });
  }

  const filter = {
    _id: id,
    $and: [
      { fuel: { $elemMatch: { _id: bill._id, status: bill.status } } },
      { fuel: { $size: booking.fuel.length } },
    ],
  };
  if (answer === "rent") {
    filter.payments = { $size: booking.payments?.length || 0 };
  }

  const saved = await Booking.updateOne(filter, { $set: changes }, { arrayFilters });
  if (!saved.modifiedCount) {
    throw new ApiError(409, "This was just changed. Please look again.");
  }

  const fresh = await getOne(id);
  if (!undo) {
    events.fuelAnswered(fresh, { ...bill, ...set });
  }
  return fresh;
}

export async function fuelForDrivers(driverId) {
  const first = { fuel: { $elemMatch: { settle: "salary" } } };
  const second = { "fuel.settle": "salary" };
  if (driverId) {
    first.fuel.$elemMatch.driverId = driverId;
    second["fuel.driverId"] = driverId;
  }

  const rows = await Booking.aggregate([
    { $match: first },
    { $unwind: "$fuel" },
    { $match: second },
    { $group: { _id: "$fuel.driverId", paise: { $sum: "$fuel.amountPaise" } } },
  ]);

  const totals = new Map();
  for (const row of rows) {
    totals.set(String(row._id), row.paise);
  }
  return totals;
}
