import { ApiError } from "../../utils/ApiError.js";
import { Booking } from "../booking/booking.model.js";
import { askFinish, startByDriver, syncMeters } from "../booking/booking.auto.js";
import { comesToday, fuelOpen, startPhotos } from "../booking/booking.state.js";
import { saveCarCheck, startPhotoCame } from "../booking/booking.ride.js";
import { fuelFor, matchForPeople } from "../booking/booking.match.js";
import { checkMatch, fuelForDrivers, photoFields, savePhoto } from "../booking/booking.proof.js";
import { deleteImages } from "../upload/upload.service.js";
import { Driver } from "../driver/driver.model.js";
import * as events from "../notification/notification.events.js";
import { Salary, Shift } from "./work.model.js";
import { kmOf, monthReport, payOf, payOfDay, thisMonth, timeOf, today } from "./work.report.js";

const MAX_KM = 2000;
const carFields = {
  path: "carId",
  select: { displayName: 1, registration: 1, images: { $slice: 1 }, locationId: 1 },
  populate: { path: "locationId", select: "name" },
};
const shiftCar = {
  path: "bookingId",
  select: "carId startDate endDate",
  populate: { path: "carId", select: "displayName registration" },
};
const place = { path: "locationId", select: "name" };

function showShift(s) {
  return {
    _id: s._id,
    bookingId: s.bookingId?._id || null,
    car: s.bookingId?.carId?.displayName || "Car removed",
    startAt: s.startAt,
    endAt: s.endAt,
    breaks: s.breaks,
    startKm: s.startKm,
    endKm: s.endKm,
    km: kmOf(s),
    ...timeOf(s),
    payType: s.payType,
    ratePaise: s.ratePaise,
    open: s.open,
    onBreak: s.open && s.breaks.some((b) => !b.endAt),
    fixedByAdmin: s.fixedByAdmin,
  };
}

async function myDriver(user) {
  const driver = await Driver.findOne({ userId: user._id }).populate(place);
  if (!driver || driver.verification !== "verified") {
    throw new ApiError(403, "You are not an approved driver yet", { code: "NOT_A_DRIVER" });
  }
  return driver;
}

async function findDriver(id) {
  const driver = await Driver.findById(id).populate(place);
  if (!driver) {
    throw new ApiError(404, "Driver not found");
  }
  return driver;
}

function carName(booking) {
  return booking.carId?.displayName || "Car removed";
}

async function ratingOf(driverId) {
  const rated = await Booking.find({ driverId, "driverRating.stars": { $gte: 1 } })
    .select("driverRating carId")
    .populate("carId", "displayName")
    .sort({ "driverRating.at": -1 })
    .lean();

  let sum = 0;
  for (const booking of rated) {
    sum += booking.driverRating.stars;
  }
  let average = null;
  if (rated.length) {
    average = Math.round((sum / rated.length) * 10) / 10;
  }

  const recent = [];
  for (const booking of rated.slice(0, 10)) {
    recent.push({ _id: booking._id, car: carName(booking), ...booking.driverRating });
  }
  return { average, count: rated.length, recent };
}

function jobsOf(driverId) {
  return Booking.find({ driverId, status: { $ne: "cancelled" } })
    .select(
      "startDate endDate status driverChosenAt returnedOn tripEndedAt finishAskedAt updatedAt"
    )
    .lean();
}
function showDriver(d) {
  return {
    _id: d._id,
    name: d.name,
    phone: d.phone,
    status: d.status,
    verification: d.verification,
    licenceNumber: d.licenceNumber,
    licenceExpiry: d.licenceExpiry,
    experienceYears: d.experienceYears,
    location: d.locationId?.name || "",
    payType: d.payType,
    payPerKmPaise: d.payPerKmPaise,
    payPerDayPaise: d.payPerDayPaise,
  };
}

function totalPaise(payments) {
  let total = 0;
  for (const payment of payments) {
    total += payment.amountPaise;
  }
  return total;
}

function checkMonth(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new ApiError(400, "Choose a month");
  }
}

async function report(driver, month = thisMonth()) {
  checkMonth(month);
  const [shifts, jobs, payments, rating, fuel] = await Promise.all([
    Shift.find({ driverId: driver._id }).populate(shiftCar).sort({ startAt: 1 }).lean(),
    jobsOf(driver._id),
    Salary.find({ driverId: driver._id }).sort({ paidAt: -1 }).lean(),
    ratingOf(driver._id),
    fuelForDrivers(driver._id),
  ]);

  const data = monthReport(shifts, jobs, month);
  const earnedPaise = payOf(shifts);
  const paidPaise = totalPaise(payments);
  const fuelPaise = fuel.get(String(driver._id)) || 0;
  const days = data.days.map((day) => ({ ...day, shifts: day.shifts.map(showShift) }));

  return {
    driver: showDriver(driver),
    month,
    summary: data.summary,
    days,
    salary: {
      earnedPaise,
      fuelPaise,
      paidPaise,
      balancePaise: earnedPaise + fuelPaise - paidPaise,
    },
    payments,
    rating,
  };
}

function showProof({ by, when, km, image, at, askNew }) {
  return { by, when, km, url: image.url, at, askNew: !!askNew };
}

function showCar(booking) {
  return {
    name: carName(booking),
    registration: booking.carId?.registration || "",
    photo: booking.carId?.images?.[0]?.url || "",
    location: booking.carId?.locationId?.name || "",
  };
}

function showCustomer(booking, live) {
  let phone = "";
  if (live) {
    phone = booking.userId?.phone || "";
  }
  return { name: booking.userId?.name || "Customer", phone };
}

// Delivery job
function showBring(b, now) {
  const live = comesToday(b);
  const startProofs = (b.proofs || []).filter((p) => p.when === "start");
  const start = startProofs.at(-1);
  const ownProofs = (b.proofs || []).filter((p) => p.by === "driver");

  let status = "completed";
  let note = "";
  if (live) {
    status = "confirmed";
    note = b.note;
  }

  return {
    _id: b._id,
    bring: true,
    status,
    startDate: b.startDate,
    endDate: b.endDate,
    days: b.days,
    pickupTime: b.pickupTime,
    pickupAddress: b.pickupAddress,
    willShare: live && !!b.shareLocation,
    note,
    car: showCar(b),
    customer: showCustomer(b, live),
    today: live && b.startDate <= now && b.endDate >= now,
    late: live && b.endDate < now,
    givenAt: b.tripStartedAt,
    startKm: start?.km ?? null,
    km: 0,
    stars: null,
    fuel: [],
    fuelWaits: [],
    fuelOpen: false,
    proofs: ownProofs.map(showProof),
  };
}

function finishInfo(b, live) {
  if (live && b.finishAskedAt) {
    return { customer: b.finishByCustomer, admin: b.finishByAdmin, note: b.finishNote };
  }
  return null;
}

function startInfo(b, live) {
  if (!live || b.tripStartedAt) {
    return null;
  }
  const photos = startPhotos(b);
  let note = "";
  if (b.startNoteFor?.includes("driver")) {
    note = b.startNote;
  }
  return {
    km: photos.driver?.km ?? null,
    customer: !!photos.customer,
    ok: !!b.startOkAt,
    note,
  };
}

function backInfo(b, live) {
  if (live && b.agreedAt) {
    return { check: b.carCheck || null, answer: b.carAnswer || null, returned: !!b.returnedOn };
  }
  return null;
}

function showJob(b, shifts, driver, now) {
  const mine = shifts.filter((s) => String(s.bookingId?._id) === String(b._id));
  const last = mine.at(-1);
  const live = b.status === "confirmed";

  let driven = 0;
  for (const shift of mine) {
    driven += kmOf(shift);
  }
  let lastKm = null;
  if (last) {
    lastKm = last.endKm ?? last.startKm;
  }

  const ownFuel = (bill) => String(bill.driverId) === String(driver._id);

  return {
    _id: b._id,
    status: b.status,
    startDate: b.startDate,
    endDate: b.endDate,
    days: b.days,
    pickupTime: b.pickupTime,
    pickupAddress: b.pickupAddress,
    willShare: live && !!b.shareLocation,
    note: b.note,
    car: showCar(b),
    customer: showCustomer(b, live),
    today: live && b.startDate <= now && b.endDate >= now,
    late: live && b.endDate < now,
    started: live && !!b.tripStartedAt,
    lastDay: live && b.endDate <= now,
    finish: finishInfo(b, live),
    start: startInfo(b, live),
    back: backInfo(b, live),
    km: Math.round(driven * 10) / 10,
    lastKm,
    stars: b.driverRating?.stars || null,
    fuelOpen: fuelOpen(b),
    match: matchForPeople(b),
    proofs: (b.proofs || []).map(showProof),
    ...fuelFor(b, "driver", ownFuel),
  };
}

function driverBookings(filter) {
  return Booking.find({ ...filter, status: { $ne: "cancelled" } })
    .populate([carFields, { path: "userId", select: "name phone" }])
    .sort({ startDate: 1 })
    .lean();
}

export async function myDay(user) {
  const driver = await myDriver(user);
  const [open, brings, jobs, shifts, payments, fuel] = await Promise.all([
    Shift.findOne({ driverId: driver._id, open: true }).populate(shiftCar).lean(),
    driverBookings({ deliverId: driver._id }),
    driverBookings({ driverId: driver._id }),
    Shift.find({ driverId: driver._id }).populate(shiftCar).sort({ startAt: 1 }).lean(),
    Salary.find({ driverId: driver._id }).select("amountPaise").lean(),
    fuelForDrivers(driver._id),
  ]);

  const now = today();
  const todayShifts = shifts.filter((s) => s.date.getTime() === now.getTime());
  const fuelPaise = fuel.get(String(driver._id)) || 0;

  let openWork = null;
  if (open) {
    openWork = showShift(open);
  }

  return {
    now: new Date(),
    today: now,
    driver: showDriver(driver),
    shift: openWork,
    todayShifts: todayShifts.map(showShift),
    brings: brings.map((b) => showBring(b, now)),
    money: {
      todayPaise: payOfDay(todayShifts),
      balancePaise: payOf(shifts) + fuelPaise - totalPaise(payments),
    },
    jobs: jobs.map((b) => showJob(b, shifts, driver, now)),
  };
}

export async function myReport(user, month) {
  return report(await myDriver(user), month);
}

async function jobToday(driver, bookingId) {
  const booking = await Booking.findOne({ _id: bookingId, driverId: driver._id });
  if (!booking) {
    throw new ApiError(404, "This is not your job", { code: "NOT_YOUR_JOB" });
  }
  if (booking.status !== "confirmed") {
    throw new ApiError(409, "This job is already over", { code: "JOB_OVER" });
  }

  const now = today();
  if (now < booking.startDate) {
    throw new ApiError(409, "You can clock in on the day the job starts", { code: "NO_JOB_TODAY" });
  }
  if (now > booking.endDate) {
    throw new ApiError(409, "The dates of this job are over. Please call the office.", {
      code: "NO_JOB_TODAY",
    });
  }
  if (booking.agreedAt) {
    throw new ApiError(409, "The customer and the office agreed that this trip is finished", {
      code: "JOB_OVER",
    });
  }
  return booking;
}

export async function startPhoto(user, { bookingId, startKm }, file) {
  const driver = await myDriver(user);
  const booking = await jobToday(driver, bookingId);
  if (booking.tripStartedAt || booking.startOkAt) {
    throw new ApiError(409, "The start is already checked", { code: "ALREADY_ADDED" });
  }
  const none = {
    _id: bookingId,
    driverId: driver._id,
    status: "confirmed",
    tripStartedAt: null,
    startOkAt: null,
    proofs: { $not: { $elemMatch: { by: "driver", when: "start" } } },
  };
  if (!(await Booking.exists(none))) {
    throw new ApiError(409, "You have already sent this photo", { code: "ALREADY_ADDED" });
  }
  const image = await savePhoto(file, `meter-driver-start-${bookingId}`);
  const saved = await Booking.updateOne(none, {
    $push: {
      proofs: { by: "driver", when: "start", km: startKm, ...photoFields(image), at: new Date() },
    },
  });
  if (!saved.modifiedCount) {
    await deleteImages([image]);
    throw new ApiError(409, "You have already sent this photo", { code: "ALREADY_ADDED" });
  }
  await checkMatch(bookingId);
  await startPhotoCame(bookingId, "driver");
  return myDay(user);
}

function alreadyClockedIn() {
  return new ApiError(409, "You are already clocked in", { code: "CLOCKED_IN" });
}

async function createShift(driver, bookingId, date, startKm) {
  let ratePaise = driver.payPerKmPaise;
  if (driver.payType === "perDay") {
    ratePaise = driver.payPerDayPaise;
  }
  await Shift.create({
    driverId: driver._id,
    bookingId,
    date,
    startAt: new Date(),
    startKm,
    payType: driver.payType,
    ratePaise,
  });
}

export async function clockIn(user, { bookingId, startKm: typed }, file) {
  const driver = await myDriver(user);
  const booking = await jobToday(driver, bookingId);
  const now = today();
  if (await Shift.exists({ driverId: driver._id, open: true })) {
    throw alreadyClockedIn();
  }

  const first = !booking.tripStartedAt;
  if (first && !booking.startOkAt) {
    throw new ApiError(409, "First the office has to check the start photos", {
      code: "START_NOT_CHECKED",
    });
  }

  let startKm = typed;
  if (first) {
    startKm = startPhotos(booking).driver?.km;
  }
  if (startKm === undefined) {
    throw new ApiError(400, "Enter what the car meter shows", {
      errors: [{ field: "startKm", message: "Enter what the car meter shows" }],
    });
  }

  const last = await Shift.findOne({ bookingId, open: false }).sort({ endAt: -1 });
  if (last && startKm < last.endKm) {
    throw new ApiError(400, `The meter showed ${last.endKm} km last time, it cannot be lower now`, {
      errors: [{ field: "startKm", message: "Lower than last time" }],
    });
  }

  let image = null;
  if (!first) {
    image = await savePhoto(file, `meter-driver-start-${bookingId}`);
  }

  try {
    await createShift(driver, bookingId, now, startKm);
  } catch (error) {
    if (image) {
      await deleteImages([image]);
    }
    if (error.code === 11000) {
      throw alreadyClockedIn();
    }
    throw error;
  }

  if (image) {
    await addProof(bookingId, "start", startKm, image);
  }
  await startByDriver(bookingId, startKm);
  await checkMatch(bookingId);
  return myDay(user);
}

function addProof(bookingId, when, km, image) {
  return Booking.updateOne(
    { _id: bookingId },
    { $push: { proofs: { by: "driver", when, km, ...photoFields(image), at: new Date() } } }
  );
}

async function save(shift) {
  try {
    await shift.save();
  } catch (error) {
    if (error.name === "VersionError") {
      throw new ApiError(409, "This was just changed. Please try again.");
    }
    throw error;
  }
}

async function openShift(user) {
  const driver = await myDriver(user);
  const shift = await Shift.findOne({ driverId: driver._id, open: true });
  if (!shift) {
    throw new ApiError(409, "Clock in first", { code: "NOT_CLOCKED_IN" });
  }
  return { shift, rest: shift.breaks.find((b) => !b.endAt) };
}

export async function startBreak(user) {
  const { shift, rest } = await openShift(user);
  if (rest) {
    throw new ApiError(409, "You are already on a break");
  }
  shift.breaks.push({ startAt: new Date() });
  await save(shift);
  return myDay(user);
}

export async function endBreak(user) {
  const { shift, rest } = await openShift(user);
  if (!rest) {
    throw new ApiError(409, "You are not on a break");
  }
  rest.endAt = new Date();
  await save(shift);
  return myDay(user);
}

function checkKm(startKm, endKm) {
  let wrong = "";
  if (endKm < startKm) {
    wrong = `The meter showed ${startKm} km at the start, it cannot be lower now`;
  } else if (endKm - startKm > MAX_KM) {
    wrong = `That is more than ${MAX_KM} km. Please check the number.`;
  }
  if (wrong) {
    throw new ApiError(400, wrong, { errors: [{ field: "endKm", message: wrong }] });
  }
}

export async function clockOut(user, { endKm, finished }, file) {
  const { shift, rest } = await openShift(user);
  checkKm(shift.startKm, endKm);
  const image = await savePhoto(file, `meter-driver-end-${shift.bookingId}`);
  const now = new Date();
  if (rest) {
    rest.endAt = now;
  }
  Object.assign(shift, { endKm, endAt: now, open: false });
  try {
    await save(shift);
  } catch (error) {
    await deleteImages([image]);
    throw error;
  }
  await addProof(shift.bookingId, "end", endKm, image);
  if (finished) {
    await askFinish(shift.bookingId);
  }
  await checkMatch(shift.bookingId);
  return myDay(user);
}

export async function finishTrip(user, { bookingId }) {
  const driver = await myDriver(user);
  if (!(await Booking.exists({ _id: bookingId, driverId: driver._id }))) {
    throw new ApiError(404, "This is not your job", { code: "NOT_YOUR_JOB" });
  }
  if (await Booking.exists({ _id: bookingId, finishAskedAt: { $ne: null } })) {
    throw new ApiError(409, "You have already sent this", { code: "ALREADY_ASKED" });
  }
  if (await Shift.exists({ bookingId, open: true })) {
    throw new ApiError(409, "Clock out first", { code: "CLOCKED_IN" });
  }
  if (!(await Shift.exists({ bookingId }))) {
    throw new ApiError(409, "Clock in first", { code: "NOT_CLOCKED_IN" });
  }
  if (!(await askFinish(bookingId))) {
    throw new ApiError(409, "This trip could not be finished. Please call the office.");
  }
  await checkMatch(bookingId);
  return myDay(user);
}

export async function checkCar(user, { bookingId, ok, note }) {
  const driver = await myDriver(user);
  if (!(await Booking.exists({ _id: bookingId, driverId: driver._id }))) {
    throw new ApiError(404, "This is not your job", { code: "NOT_YOUR_JOB" });
  }
  await saveCarCheck(bookingId, { ok, note });
  return myDay(user);
}

function ratingSummary(rated) {
  if (!rated) {
    return { average: null, count: 0 };
  }
  return { average: Math.round(rated.average * 10) / 10, count: rated.count || 0 };
}

export async function listWork(month = thisMonth()) {
  checkMonth(month);
  const [drivers, shifts, jobs, payments, ratings, fuel] = await Promise.all([
    Driver.find({ verification: "verified" }).populate(place).sort({ name: 1 }),
    Shift.find().populate(shiftCar).sort({ startAt: 1 }).lean(),
    Booking.find({ driverId: { $ne: null }, status: { $ne: "cancelled" } })
      .select(
        "driverId startDate endDate status driverChosenAt returnedOn tripEndedAt finishAskedAt updatedAt"
      )
      .lean(),
    Salary.aggregate([{ $group: { _id: "$driverId", paise: { $sum: "$amountPaise" } } }]),
    Booking.aggregate([
      { $match: { "driverRating.stars": { $gte: 1 } } },
      {
        $group: { _id: "$driverId", average: { $avg: "$driverRating.stars" }, count: { $sum: 1 } },
      },
    ]),
    fuelForDrivers(),
  ]);

  function matching(list, id, key = "driverId") {
    return list.filter((item) => String(item[key]) === String(id));
  }

  const items = drivers.map((driver) => {
    const mine = matching(shifts, driver._id);
    const open = mine.find((s) => s.open);
    const [rated] = matching(ratings, driver._id, "_id");
    const [paid] = matching(payments, driver._id, "_id");
    const fuelPaise = fuel.get(String(driver._id)) || 0;

    let openWork = null;
    if (open) {
      openWork = showShift(open);
    }

    return {
      driver: showDriver(driver),
      shift: openWork,
      summary: monthReport(mine, matching(jobs, driver._id), month).summary,
      balancePaise: payOf(mine) + fuelPaise - (paid?.paise || 0),
      rating: ratingSummary(rated),
    };
  });

  return { month, items };
}

export async function driverReport(id, month) {
  return report(await findDriver(id), month);
}

function payText(driver) {
  let paise = driver.payPerKmPaise;
  if (driver.payType === "perDay") {
    paise = driver.payPerDayPaise;
  }
  return `${driver.payType} ${paise}`;
}

export async function changePay(id, { payType, perKm, perDay }) {
  const driver = await findDriver(id);
  if (payType === "perDay" && !perDay) {
    throw new ApiError(400, "Enter the salary for one day", {
      errors: [{ field: "perDay", message: "Enter the salary for one day" }],
    });
  }

  const before = payText(driver);
  Object.assign(driver, {
    payType,
    payPerKmPaise: Math.round(perKm * 100),
    payPerDayPaise: Math.round(perDay * 100),
  });
  await driver.save();

  if (payText(driver) !== before) {
    events.payChanged(driver);
  }
  return showDriver(driver);
}

export async function addSalary(id, { amount, method, note }) {
  const driver = await findDriver(id);
  const payment = await Salary.create({
    driverId: driver._id,
    amountPaise: Math.round(amount * 100),
    method,
    note,
  });
  events.salaryPaid(driver, payment.amountPaise);
  return payment;
}

export async function removeSalary(id) {
  if (!(await Salary.findByIdAndDelete(id))) {
    throw new ApiError(404, "Payment not found");
  }
}

function checkClockOut(end, startAt) {
  if (Number.isNaN(end.getTime())) {
    throw new ApiError(400, "Choose the clock out time");
  }
  if (end <= startAt || end > new Date()) {
    throw new ApiError(
      400,
      "The clock out time must be after the clock in time, and not in the future"
    );
  }
}

// Cut breaks
function cutBreaks(breaks, end) {
  const kept = breaks.filter((pause) => pause.startAt < end);
  return kept.map((pause) => {
    let endAt = end;
    if (pause.endAt && pause.endAt < end) {
      endAt = pause.endAt;
    }
    return { startAt: pause.startAt, endAt };
  });
}

export async function fixShift(id, { startKm, endKm, endAt }) {
  const shift = await Shift.findById(id);
  if (!shift) {
    throw new ApiError(404, "This work time was not found");
  }
  checkKm(startKm, endKm);

  if (shift.open || endAt) {
    const end = new Date(endAt || NaN);
    checkClockOut(end, shift.startAt);
    shift.endAt = end;
    shift.breaks = cutBreaks(shift.breaks, end);
  }

  Object.assign(shift, { startKm, endKm, open: false, fixedByAdmin: true });
  await save(shift);
  await syncMeters(shift.bookingId);
}
