import mongoose from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { ROLES } from "../../config/roles.js";
import { Car } from "../car/car.model.js";
import "../location/location.model.js";
import { Booking } from "./booking.model.js";
import { setDriver } from "./booking.drivers.js";
import {
  bringFilter,
  fuelOpen,
  guided,
  ourPerson,
  papersFilter,
  startFilter,
  stepped,
  waitingFilter,
  waitsForDriver,
} from "./booking.state.js";
import { billReady, fuelFor, matchForPeople, matchOf, openBills } from "./booking.match.js";
import { ridesTodo } from "./booking.ride.js";
import { dropPapers, needPapers, uploadPapers } from "./booking.self.js";
import { checkAccepted, fromTerms } from "../agreement/agreement.service.js";
import { Agreement } from "../agreement/agreement.model.js";
export { listDrivers } from "./booking.drivers.js";
import { User } from "../user/user.model.js";
import { pageOfQuery, readSort, searchRegex } from "../../utils/paginate.js";
import { uploadImage, deleteImages } from "../upload/upload.service.js";
import * as events from "../notification/notification.events.js";
import { today } from "../work/work.report.js";

export function perKmPrice(booking, km) {
  const kmCharge = Math.round(km * booking.ratePaise);
  const minimum = booking.minimumBlockPaise || 0;
  const ride = Math.max(minimum, kmCharge);
  const allowance = (booking.allowancePaise || 0) * booking.days;
  return { kmCharge, minimum, ride, allowance, total: ride + allowance };
}

function populateBooking(booking) {
  return booking.populate([
    carFields,
    { path: "userId", select: "name email phone" },
    driverForAdmin,
    deliverForAdmin,
  ]);
}

function checkHasDriver(booking) {
  if (waitsForDriver(booking)) {
    throw new ApiError(409, "First choose a driver for this booking", { code: "DRIVER_NEEDED" });
  }
}

function checkHasStarted(booking) {
  if (booking.startDate > today()) {
    throw new ApiError(409, "You can do this from the day the trip starts", { code: "NOT_NOW" });
  }
}

function checkNotGuided(booking) {
  if (stepped(booking)) {
    throw new ApiError(
      409,
      "This booking ends step by step: check the car and the meter, then take the money and the key",
      { code: "STEP_BY_STEP" }
    );
  }
  if (guided(booking)) {
    throw new ApiError(
      409,
      "This ride ends step by step: the driver finishes the trip, both agree, then you take the car, the money and the key",
      { code: "STEP_BY_STEP" }
    );
  }
}

async function findBooking(id) {
  const booking = await Booking.findById(id);
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  return booking;
}

const driverForAdmin = { path: "driverId", select: "name phone status verification" };
const driverForCustomer = { path: "driverId", select: "name" };
const deliverForAdmin = { path: "deliverId", select: "name phone status verification" };
const deliverForCustomer = { path: "deliverId", select: "name" };

const DAY = 24 * 60 * 60 * 1000;

function toDay(text) {
  return new Date(`${text}T00:00:00.000Z`);
}

const carFields = {
  path: "carId",
  select: "displayName registration images locationId",
  populate: { path: "locationId", select: "name" },
};

function findClash(carId, start, end, session, exceptId) {
  const filter = {
    carId,
    status: { $ne: "cancelled" },
    startDate: { $lte: end },
    endDate: { $gte: start },
  };
  if (exceptId) {
    filter._id = { $ne: exceptId };
  }
  return Booking.findOne(filter).session(session);
}

async function saveIfFree({ carId, start, end, exceptId }, save) {
  let result;
  await mongoose.connection.transaction(async (session) => {
    await Car.updateOne(
      { _id: carId },
      { $inc: { calendarRevision: 1 } },
      { session, timestamps: false }
    );
    if (await findClash(carId, start, end, session, exceptId)) {
      throw new ApiError(409, "This car is already booked for some of these dates", {
        code: "CAR_ALREADY_BOOKED",
      });
    }
    result = await save(session);
  });
  return result;
}

const MAX_DAYS = 90;
const MAX_AHEAD = 365;

function checkDates(start, end) {
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new ApiError(400, "Invalid dates");
  }
  if (start < today()) {
    throw new ApiError(400, "Pickup date cannot be in the past");
  }
  if (end < start) {
    throw new ApiError(400, "Return date must be on or after the pickup date");
  }
  if ((end - start) / DAY >= MAX_DAYS) {
    throw new ApiError(
      400,
      `You can book up to ${MAX_DAYS} days here. Please call us for a longer trip.`
    );
  }
  if ((start - today()) / DAY > MAX_AHEAD) {
    throw new ApiError(400, "You can book up to one year ahead");
  }
}

function checkCarFree(car) {
  if (!car) {
    throw new ApiError(404, "Car not found");
  }
  if (car.availability === "available") {
    return;
  }
  let reason = "is not available";
  if (car.availability === "in_service") {
    reason = "is in service";
  }
  throw new ApiError(409, `This car ${reason} right now`, { code: "CAR_NOT_AVAILABLE" });
}

function checkAddress(address, self) {
  if (address) {
    return;
  }
  let message = "Enter the address where the driver should pick you up";
  let fieldMessage = "Enter the pickup address";
  if (self) {
    message = "Enter the address where we should bring the car";
    fieldMessage = "Enter the address";
  }
  throw new ApiError(400, message, {
    errors: [{ field: "pickupAddress", message: fieldMessage }],
  });
}

function findPlan(car, data) {
  const plan = car.plans.find(
    (p) =>
      p.isActive &&
      p.drivingOption === data.drivingOption &&
      (!data.pricingType || p.pricingType === data.pricingType)
  );
  if (!plan) {
    throw new ApiError(400, "This car has no plan for that driving option and price type");
  }
  return plan;
}

// Price details
function priceFields(plan, days, data) {
  if (plan.pricingType === "daily") {
    return {
      estimatedPaise: days * (plan.ratePaise + (plan.allowancePaise || 0)),
      estimatedKm: 0,
      minimumBlockPaise: 0,
    };
  }

  const estimatedKm = Number(data.estimatedKm) || 0;
  const minimumBlockPaise = plan.minimumBlockPaise || plan.ratePaise;
  const price = perKmPrice(
    {
      ratePaise: plan.ratePaise,
      minimumBlockPaise,
      allowancePaise: plan.allowancePaise,
      days,
    },
    estimatedKm
  );
  return { estimatedPaise: price.total, estimatedKm, minimumBlockPaise };
}

export async function create(userId, data, files) {
  const start = toDay(data.startDate);
  const end = toDay(data.endDate);
  checkDates(start, end);

  const car = await Car.findById(data.carId);
  checkCarFree(car);

  const self = data.drivingOption === "self";
  checkAddress(data.pickupAddress, self);
  const terms = await checkAccepted(data.drivingOption, data.agreed, data.termsVersion);
  if (self) {
    needPapers(files);
  }

  const plan = findPlan(car, data);
  const days = Math.round((end - start) / DAY) + 1;
  const price = priceFields(plan, days, data);

  const values = {
    userId,
    carId: car._id,
    startDate: start,
    endDate: end,
    days,
    drivingOption: plan.drivingOption,
    pricingType: plan.pricingType,
    ratePaise: plan.ratePaise,
    estimatedPaise: price.estimatedPaise,
    estimatedKm: price.estimatedKm,
    minimumBlockPaise: price.minimumBlockPaise,
    allowancePaise: plan.allowancePaise || 0,
    pickupTime: data.pickupTime,
    pickupAddress: data.pickupAddress,
    shareLocation: !!data.shareLocation,
    note: data.note,
  };

  if (self) {
    if (await findClash(car._id, start, end, null)) {
      throw new ApiError(409, "This car is already booked for some of these dates", {
        code: "CAR_ALREADY_BOOKED",
      });
    }
    values.papers = await uploadPapers(files);
  }

  let booking;
  try {
    const saved = await saveIfFree({ carId: car._id, start, end }, async (session) => {
      const created = await Booking.create([values], { session });
      await Agreement.create([fromTerms(created[0], terms, new Date())], { session });
      return created;
    });
    booking = saved[0];
  } catch (error) {
    if (self) {
      await dropPapers(values.papers);
    }
    throw error;
  }

  await booking.populate(carFields);
  events.carBooked(booking);
  return booking;
}

export function forCustomer(booking) {
  const { proofCheck, ...fields } = booking.toObject();
  return {
    ...fields,
    match: matchForPeople({ ...fields, proofCheck }),
    fuelOpen: fuelOpen(fields),
    ...fuelFor(fields, "customer"),
  };
}

export async function listMine(userId) {
  const bookings = await Booking.find({ userId })
    .populate([carFields, driverForCustomer, deliverForCustomer])
    .sort({ startDate: -1 });
  return bookings.map(forCustomer);
}

export const matchFields =
  "status drivingOption pricingType finishAskedAt startOdometer endOdometer proofCheck proofs.by proofs.when proofs.km proofs.at fuel.by fuel.pair fuel.km fuel.status fuel.amountPaise";

const listCarFields = {
  path: "carId",
  select: { displayName: 1, registration: 1, images: { $slice: 1 }, locationId: 1 },
  populate: { path: "locationId", select: "name" },
};

const STEPS = {
  driver: ["waiting", "confirmed", "start", "running", "checking", "returning", "completed"],
  self: ["papers", "bring", "confirmed", "running", "returning", "completed"],
};

// Photo checks
async function proofBookingIds() {
  const bookings = await Booking.find({
    status: { $ne: "cancelled" },
    "proofs.0": { $exists: true },
  })
    .select(matchFields)
    .lean();
  const toCheck = bookings.filter((b) => matchOf(b).state === "check");
  return toCheck.map((b) => b._id);
}

async function statusFilter(query) {
  const filter = {};
  if (query.status === "waiting") {
    Object.assign(filter, waitingFilter());
  } else if (query.status) {
    filter.status = String(query.status);
  }

  if (query.status === "running") {
    Object.assign(filter, {
      status: "confirmed",
      tripStartedAt: { $ne: null },
      finishAskedAt: null,
      agreedAt: null,
      backAt: null,
    });
  }
  if (query.status === "papers") {
    Object.assign(filter, papersFilter());
  }
  if (query.status === "bring") {
    Object.assign(filter, bringFilter());
  }
  if (query.status === "checking") {
    Object.assign(filter, { status: "confirmed", finishAskedAt: { $ne: null }, agreedAt: null });
  }
  if (query.status === "returning") {
    Object.assign(filter, {
      status: "confirmed",
      $and: [{ $or: [{ agreedAt: { $ne: null } }, { backAt: { $ne: null } }] }],
    });
  }
  if (query.status === "start") {
    Object.assign(filter, startFilter());
  }
  if (query.status === "fuel") {
    delete filter.status;
    filter.fuel = { $elemMatch: { status: "pending" } };
  }
  if (query.status === "proof") {
    delete filter.status;
    filter._id = { $in: await proofBookingIds() };
  }
  if (query.status === "confirmed") {
    Object.assign(filter, {
      tripStartedAt: null,
      finishAskedAt: null,
      agreedAt: null,
      backAt: null,
      $nor: [waitingFilter(), startFilter(), papersFilter(), bringFilter()],
    });
  }
  return filter;
}
function ofKind(filter, kind) {
  if (!STEPS[kind]) {
    return filter;
  }
  return { $and: [filter, { drivingOption: kind }] };
}

const OURS = {
  driver: { waiting: {}, start: {}, checking: { finishByAdmin: { $ne: "yes" } }, returning: {} },
  self: {
    papers: {
      "papers.licence.state": { $ne: "refused" },
      "papers.idProof.state": { $ne: "refused" },
    },
    bring: {},
    returning: {},
  },
};

async function findOurIds(kind, status, more) {
  const filter = ofKind(await statusFilter({ status }), kind);
  return Booking.find({ $and: [filter, more] })
    .select("_id")
    .lean();
}

async function findReadyBills() {
  const bookings = await Booking.find(await statusFilter({ status: "fuel" }))
    .select("drivingOption fuel.by fuel.pair fuel.status")
    .lean();
  return bookings.filter((b) => openBills(b).some((f) => billReady(b, f)));
}

async function findProofIds() {
  const filter = await statusFilter({ status: "proof" });
  return filter._id.$in.map((_id) => ({ _id }));
}

async function countOne(kind, status) {
  const filter = ofKind(await statusFilter({ status }), kind);
  const count = await Booking.countDocuments(filter);
  return { kind, status, count };
}

export async function countSteps() {
  const waits = new Set();
  const need = { driver: {}, self: {} };

  function addWaiting(bookings) {
    for (const booking of bookings) {
      waits.add(String(booking._id));
    }
    return bookings.length;
  }

  const ourJobs = [];
  for (const [kind, list] of Object.entries(OURS)) {
    for (const [status, more] of Object.entries(list)) {
      const job = findOurIds(kind, status, more).then((bookings) => {
        need[kind][status] = addWaiting(bookings);
      });
      ourJobs.push(job);
    }
  }
  const bills = findReadyBills().then(addWaiting);
  const proofs = findProofIds().then(addWaiting);

  const countJobs = [];
  for (const [kind, statuses] of Object.entries(STEPS)) {
    for (const status of statuses) {
      countJobs.push(countOne(kind, status));
    }
  }
  const rows = await Promise.all(countJobs);

  const steps = { driver: {}, self: {} };
  for (const { kind, status, count } of rows) {
    steps[kind][status] = count;
  }

  const [fuel, proof] = await Promise.all([bills, proofs, ...ourJobs]);
  return { steps, need, fuel, proof, bookings: waits.size };
}

export async function listAll(query) {
  const filter = await statusFilter(query);
  if (query.carId) {
    filter.carId = String(query.carId);
  }

  const search = searchRegex(query.search);
  if (search) {
    const plate = new RegExp(search.source.replace(/\s+/g, "\\s*"), "i");
    const [users, cars] = await Promise.all([
      User.find({ $or: [{ name: search }, { email: search }, { phone: search }] }).select("_id"),
      Car.find({ $or: [{ displayName: search }, { registration: plate }] }).select("_id"),
    ]);
    filter.$or = [
      { userId: { $in: users.map((item) => item._id) } },
      { carId: { $in: cars.map((item) => item._id) } },
    ];
  }

  const sort = readSort(query, [
    "createdAt",
    "startDate",
    "endDate",
    "estimatedPaise",
    "status",
    "days",
  ]);
  return pageOfQuery(Booking, ofKind(filter, query.kind), query, {
    sort,
    lean: true,
    populate: [
      listCarFields,
      { path: "userId", select: "name email phone" },
      driverForAdmin,
      deliverForAdmin,
    ],
  });
}

export async function getOne(id) {
  const booking = await Booking.findById(id).populate([
    carFields,
    { path: "userId", select: "name email phone" },
    driverForAdmin,
    deliverForAdmin,
  ]);
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  return booking;
}

export async function getOneWithMatch(id) {
  const booking = (await getOne(id)).toObject();
  return {
    ...booking,
    match: booking.status === "cancelled" ? null : matchOf(booking),
    guided: guided(booking),
    todo: booking.agreedAt && booking.status === "confirmed" ? ridesTodo(booking) : null,
  };
}

export async function bookedDates(carId) {
  const items = await Booking.find({
    carId,
    status: { $ne: "cancelled" },
    endDate: { $gte: today() },
  })
    .select("startDate endDate")
    .sort({ startDate: 1 });
  return { items };
}

function checkCanComplete(booking) {
  if (booking.status === "cancelled") {
    throw new ApiError(409, "This booking is cancelled. Bring it back first, then finish it.", {
      code: "CANCELLED",
    });
  }
  checkHasStarted(booking);
  checkHasDriver(booking);
  checkNotGuided(booking);
}

// Undo finish
async function reopenTrip(booking) {
  Object.assign(booking, {
    finishedByDriver: false,
    tripEndedAt: null,
    finishAskedAt: null,
    finishByCustomer: null,
    finishByAdmin: null,
    finishNote: "",
    agreedAt: null,
    carCheck: null,
    carAnswer: null,
    keyAt: null,
    returnedOn: null,
    extraDays: 0,
    extraRentPaise: 0,
    penaltyPerDayPaise: 0,
    penaltyPaise: 0,
  });
  if (booking.pricingType === "perKm" || stepped(booking)) {
    Object.assign(booking, { endOdometer: null, actualKm: null, finalPaise: null });
  }
  if (stepped(booking)) {
    await Booking.updateOne(
      { _id: booking._id },
      { $set: { backAt: null }, $pull: { proofs: { by: "office", when: "end" } } },
      { timestamps: false }
    );
  }
}

async function restoreDriver(booking, oldDriver) {
  try {
    await setDriver(booking._id, oldDriver);
    booking.driverId = oldDriver;
    events.driverChosen(booking, oldDriver);
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error;
    }
  }
}

export async function changeStatus(id, status) {
  const booking = await findBooking(id);

  if (status === "completed" && booking.status !== "completed") {
    checkCanComplete(booking);
  }

  const back = status !== "cancelled" && booking.status === "cancelled";
  const changed = booking.status !== status;

  let oldDriver = null;
  if (changed && status === "confirmed") {
    oldDriver = booking.driverId;
  }
  if (oldDriver) {
    booking.driverId = null;
  }

  let bringer = null;
  if (changed && status === "cancelled") {
    bringer = booking.deliverId;
  }
  if (bringer && !booking.tripStartedAt) {
    booking.deliverId = null;
  }

  if (changed && status === "confirmed" && booking.finishedByDriver) {
    await reopenTrip(booking);
  }
  booking.status = status;

  if (back) {
    const range = {
      carId: booking.carId,
      start: booking.startDate,
      end: booking.endDate,
      exceptId: booking._id,
    };
    await saveIfFree(range, (session) => booking.save({ session }));
  } else {
    await booking.save();
  }
  if (oldDriver) {
    await restoreDriver(booking, oldDriver);
  }

  await populateBooking(booking);
  if (changed) {
    events.carStatusChanged(booking);
  }
  if (changed && status === "cancelled") {
    events.driverJobGone(booking, booking.driverId || (!booking.tripStartedAt && bringer));
  }
  return booking;
}

export async function changeDriver(id, driverId) {
  const { before } = await setDriver(id, driverId);
  const booking = await getOne(id);
  if (String(before || "") !== String(driverId || "")) {
    events.driverJobGone(booking, before);
    if (stepped(booking)) {
      if (driverId) {
        events.bringerChosen(booking);
      }
      return booking;
    }
    events.driverChosen(booking, driverId);
    if (booking.driverId) {
      events.customerGotDriver(booking, !before);
    }
  }
  return booking;
}

export async function rateDriver(user, id, { stars, comment }) {
  const booking = await findBooking(id);
  if (String(booking.userId) !== String(user._id)) {
    throw new ApiError(403, "You can only rate the driver of your own trip");
  }
  if (!booking.driverId) {
    throw new ApiError(400, "This trip had no driver");
  }
  if (booking.status !== "completed") {
    throw new ApiError(409, "You can rate the driver after the trip");
  }

  const first = !booking.driverRating?.stars;
  booking.driverRating = { stars, comment: comment || "", at: new Date() };
  await booking.save();
  await booking.populate([carFields, driverForCustomer]);
  if (first) {
    events.driverRated(booking);
  }
  return booking;
}

function checkPerKmTrip(booking) {
  if (booking.pricingType !== "perKm") {
    throw new ApiError(400, "Trip meter readings are only used for per-km bookings");
  }
  if (booking.status === "cancelled") {
    throw new ApiError(409, "This booking is cancelled");
  }
  if (booking.status === "completed") {
    throw new ApiError(409, "This trip is already completed");
  }
  if (stepped(booking)) {
    checkNotGuided(booking);
  }
  checkHasStarted(booking);
  checkHasDriver(booking);
}

export async function startTrip(id, data, file) {
  const booking = await findBooking(id);
  checkPerKmTrip(booking);
  if (!file) {
    throw new ApiError(400, "Upload a photo of the meter");
  }

  const image = await uploadImage(file, `trip-start-${booking._id}`, "uploads");
  const oldImage = booking.startMeterImage?.publicId ? booking.startMeterImage : null;

  booking.startOdometer = data.startOdometer;
  booking.startMeterImage = image;
  booking.startedByDriver = false;
  booking.tripStartedAt = booking.tripStartedAt || new Date();
  if (data.note) {
    booking.tripNote = data.note;
  }

  try {
    await booking.save();
  } catch (error) {
    await deleteImages([image]);
    throw error;
  }
  if (oldImage) {
    await deleteImages([oldImage]);
  }
  return populateBooking(booking);
}

export async function endTrip(id, data, file) {
  const booking = await findBooking(id);
  checkPerKmTrip(booking);
  if (booking.agreedAt) {
    throw new ApiError(409, "Both sides already agreed to the meter numbers");
  }
  if (!file) {
    throw new ApiError(400, "Upload a photo of the meter at the end of the trip");
  }

  const startOdometer = booking.startOdometer ?? data.startOdometer;
  if (startOdometer === undefined || startOdometer === null) {
    throw new ApiError(400, "Enter the odometer reading at the start of the trip");
  }
  if (data.endOdometer < startOdometer) {
    throw new ApiError(400, "End reading cannot be lower than the start reading");
  }

  const image = await uploadImage(file, `trip-end-${booking._id}`, "uploads");
  const actualKm = Math.round((data.endOdometer - startOdometer) * 10) / 10;
  const minimum = booking.minimumBlockPaise || booking.ratePaise;

  booking.minimumBlockPaise = minimum;
  booking.startOdometer = startOdometer;
  booking.endOdometer = data.endOdometer;
  booking.actualKm = actualKm;
  booking.finalPaise = perKmPrice(booking, actualKm).total;
  booking.endMeterImage = image;
  const asks = guided(booking);
  if (asks) {
    Object.assign(booking, {
      finishAskedAt: new Date(),
      finishByAdmin: "yes",
      finishByCustomer: null,
      finishNote: "",
    });
  } else {
    Object.assign(booking, { tripEndedAt: new Date(), status: "completed" });
  }
  if (data.note) {
    booking.tripNote = data.note;
  }

  try {
    await booking.save();
  } catch (error) {
    await deleteImages([image]);
    throw error;
  }
  await populateBooking(booking);
  if (asks) {
    events.finishAsked(booking);
  } else {
    events.carStatusChanged(booking);
  }
  return booking;
}

function pickupMoment({ startDate, pickupTime }) {
  const [hours, minutes] = (pickupTime || "10:00").split(":").map(Number);
  const indiaOffset = 330;
  return startDate.getTime() + (hours * 60 + minutes - indiaOffset) * 60000;
}

function checkCanCancel(booking, user, mine) {
  if (!mine && user.role !== ROLES.ADMIN) {
    throw new ApiError(403, "You can only cancel your own booking");
  }
  if (booking.status !== "confirmed") {
    throw new ApiError(409, `This booking is already ${booking.status}`);
  }
  if (booking.tripStartedAt && user.role !== ROLES.ADMIN) {
    throw new ApiError(409, "This trip has already started and cannot be cancelled");
  }
  const plainSelfDrive = booking.drivingOption === "self" && !stepped(booking);
  if (plainSelfDrive && user.role !== ROLES.ADMIN && Date.now() > pickupMoment(booking)) {
    throw new ApiError(409, "Your pickup time is over. Please call our office to cancel.", {
      code: "PICKUP_OVER",
    });
  }
}

export async function cancel(user, id) {
  const booking = await findBooking(id);
  const mine = String(booking.userId) === String(user._id);
  checkCanCancel(booking, user, mine);

  let ours = ourPerson(booking);
  if (booking.tripStartedAt && stepped(booking)) {
    ours = null;
  }

  booking.status = "cancelled";
  if (!booking.tripStartedAt) {
    booking.deliverId = null;
  }
  await booking.save();
  await booking.populate([carFields, driverForCustomer]);

  if (mine) {
    events.carCancelledByCustomer(booking, user);
  } else {
    events.carStatusChanged(booking);
  }
  events.driverJobGone(booking, ours);
  return booking;
}

function hasValue(value) {
  return value !== null && value !== undefined;
}

export function amountDue(booking) {
  let base = booking.estimatedPaise;
  if (hasValue(booking.finalPaise)) {
    base = booking.finalPaise;
  }
  return base + (booking.extraRentPaise || 0) + (booking.penaltyPaise || 0);
}
export function amountPaid(booking) {
  let total = 0;
  for (const payment of booking.payments || []) {
    total += payment.amountPaise;
  }
  // Fuel rent
  for (const bill of booking.fuel || []) {
    if (bill.settle === "rent") {
      total += bill.amountPaise;
    }
  }
  return total;
}
export function finalKnown(booking) {
  return booking.pricingType === "daily" || hasValue(booking.finalPaise);
}

export async function addPayment(id, data) {
  const amountPaise = Math.round(data.amount * 100);
  for (let turn = 0; turn < 5; turn++) {
    const booking = await findBooking(id);
    checkPayment(booking, amountPaise);
    const saved = await Booking.findOneAndUpdate(
      { _id: id, status: { $ne: "cancelled" }, updatedAt: booking.updatedAt },
      {
        $push: {
          payments: {
            amountPaise,
            method: data.method,
            reference: data.reference || "",
            note: data.note || "",
            paidAt: new Date(),
          },
        },
      },
      { returnDocument: "after" }
    );
    if (!saved) {
      continue;
    }
    await populateBooking(saved);
    events.paymentReceived(saved, amountPaise);
    return saved;
  }
  throw new ApiError(409, "This was just changed. Please look again.");
}

function checkPayment(booking, amountPaise) {
  if (booking.status === "cancelled") {
    throw new ApiError(409, "This booking is cancelled");
  }
  const balance = amountDue(booking) - amountPaid(booking);

  if (finalKnown(booking) && amountPaise > balance) {
    throw new ApiError(400, "Amount is more than the balance due", {
      errors: [{ field: "amount", message: "Amount is more than the balance due" }],
    });
  }
}

export async function removePayment(id, paymentId) {
  const booking = await findBooking(id);
  const payment = booking.payments.id(paymentId);
  if (!payment) {
    throw new ApiError(404, "Payment not found");
  }

  payment.deleteOne();
  await booking.save();
  return populateBooking(booking);
}

function defaultPenaltyPaise(booking) {
  if (booking.pricingType === "daily") {
    return Math.round(booking.ratePaise / 2);
  }
  return 50000;
}

export function lateFields(booking, returnDate, penaltyPerDay = defaultPenaltyPaise(booking)) {
  const extraDays = Math.max(0, Math.round((returnDate - booking.endDate) / DAY));

  let extraRentPaise = 0;
  if (booking.pricingType === "daily") {
    extraRentPaise = extraDays * booking.ratePaise;
  }

  return {
    returnedOn: returnDate,
    extraDays,
    penaltyPerDayPaise: penaltyPerDay,
    extraRentPaise,
    penaltyPaise: extraDays * penaltyPerDay,
  };
}

export async function returnCar(id, data) {
  const booking = await findBooking(id);
  if (booking.status === "cancelled") {
    throw new ApiError(409, "This booking is cancelled");
  }
  if (booking.pricingType === "perKm" && !hasValue(booking.finalPaise)) {
    throw new ApiError(409, "End the trip with the meter reading first");
  }
  checkHasDriver(booking);

  const byStep = guided(booking);
  if (byStep && booking.status === "confirmed" && !booking.agreedAt) {
    checkNotGuided(booking);
  }

  const returnDate = toDay(data.returnDate);
  if (returnDate < booking.startDate) {
    throw new ApiError(400, "Return date cannot be before the start date");
  }
  if (returnDate > today()) {
    throw new ApiError(400, "Return date cannot be in the future");
  }

  let penaltyPerDay;
  if (data.penaltyPerDay !== undefined) {
    penaltyPerDay = Math.round(data.penaltyPerDay * 100);
  }
  Object.assign(booking, lateFields(booking, returnDate, penaltyPerDay));

  const finished = booking.status !== "completed" && !byStep;
  if (finished) {
    booking.status = "completed";
  }
  await booking.save();
  await populateBooking(booking);
  if (finished) {
    events.carStatusChanged(booking);
  }
  return booking;
}
