import { ApiError } from "../../utils/ApiError.js";
import { ROLES } from "../../config/roles.js";
import { Car } from "../car/car.model.js";
import "../location/location.model.js"; // registers the model used by populate
import { Booking } from "./booking.model.js";
import { User } from "../user/user.model.js";
import { Document } from "../document/document.model.js";
import { pageOfQuery, readSort, searchRegex } from "../../utils/paginate.js";
import { uploadImage, deleteImages } from "../upload/upload.service.js";

// Final price of a per-km trip: kilometres × rate, never below the minimum charge, plus driver allowance
export function perKmPrice(booking, km) {
  const kmCharge = Math.round(km * booking.ratePaise);
  const minimum = booking.minimumBlockPaise || 0;
  const ride = Math.max(minimum, kmCharge);
  const allowance = (booking.allowancePaise || 0) * booking.days;
  return { kmCharge, minimum, ride, allowance, total: ride + allowance };
}

const populateBooking = (booking) =>
  booking.populate([carFields, { path: "userId", select: "name email phone" }]);

async function findBooking(id) {
  const booking = await Booking.findById(id);
  if (!booking) throw new ApiError(404, "Booking not found");
  return booking;
}

const DAY = 24 * 60 * 60 * 1000;

// "2026-12-25" -> midnight UTC of that day, so dates compare the same everywhere
const toDay = (text) => new Date(`${text}T00:00:00.000Z`);

const carFields = { path: "carId", select: "displayName registration images locationId", populate: { path: "locationId", select: "name" } };

// ---- The check you asked about ---------------------------------------------
// Two bookings clash when each one starts before the other one ends:
//   old.startDate <= new.endDate  AND  old.endDate >= new.startDate
// Cancelled bookings do not count.
const findClash = (carId, start, end) =>
  Booking.findOne({
    carId,
    status: { $ne: "cancelled" },
    startDate: { $lte: end },
    endDate: { $gte: start },
  });

export const create = async (userId, data) => {
  const start = toDay(data.startDate);
  const end = toDay(data.endDate);
  const today = toDay(new Date().toISOString().slice(0, 10));

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) throw new ApiError(400, "Invalid dates");
  if (start < today) throw new ApiError(400, "Pickup date cannot be in the past");
  if (end < start) throw new ApiError(400, "Return date must be on or after the pickup date");

  // 1. Does the car exist, and is it open for booking?
  const car = await Car.findById(data.carId);
  if (!car) throw new ApiError(404, "Car not found");
  if (car.availability !== "available") {
    const reason = car.availability === "in_service" ? "is in service" : "is not available";
    throw new ApiError(409, `This car ${reason} right now`, { code: "CAR_NOT_AVAILABLE" });
  }

  // Self drive needs the customer's licence and ID proof (a rejected file does not count).
  // With a driver, the customer must tell us where to pick them up.
  if (data.drivingOption === "self") {
    const have = await Document.find({ ownerType: "user", ownerId: userId, kind: { $in: ["licence", "idProof"] }, reviewStatus: { $ne: "rejected" } }).distinct("kind");
    if (!have.includes("licence") || !have.includes("idProof")) {
      throw new ApiError(400, "Upload your driving licence and ID proof first (My documents)", { code: "DOCUMENTS_REQUIRED" });
    }
  } else if (!data.pickupAddress) {
    throw new ApiError(400, "Enter the address where the driver should pick you up", {
      errors: [{ field: "pickupAddress", message: "Enter the pickup address" }],
    });
  }

  // 2. Is it already booked on any of these days?
  const clash = await findClash(car._id, start, end);
  if (clash) {
    throw new ApiError(409, "This car is already booked for some of these dates", { code: "CAR_ALREADY_BOOKED" });
  }

  // 3. Find the price plan the customer chose
  const plan = car.plans.find(
    (p) => p.isActive && p.drivingOption === data.drivingOption && (!data.pricingType || p.pricingType === data.pricingType)
  );
  if (!plan) throw new ApiError(400, "This car has no plan for that driving option and price type");

  const days = Math.round((end - start) / DAY) + 1;
  const estimatedKm = plan.pricingType === "perKm" ? Number(data.estimatedKm) || 0 : 0;
  const estimatedPaise =
    plan.pricingType === "daily"
      ? days * (plan.ratePaise + (plan.allowancePaise || 0))
      : perKmPrice(
          {
            ratePaise: plan.ratePaise,
            minimumBlockPaise: plan.minimumBlockPaise || plan.ratePaise,
            allowancePaise: plan.allowancePaise,
            days,
          },
          estimatedKm
        ).total;

  const booking = await Booking.create({
    userId,
    carId: car._id,
    startDate: start,
    endDate: end,
    days,
    drivingOption: plan.drivingOption,
    pricingType: plan.pricingType,
    ratePaise: plan.ratePaise,
    estimatedPaise,
    estimatedKm,
    minimumBlockPaise: plan.pricingType === "perKm" ? plan.minimumBlockPaise || plan.ratePaise : 0,
    allowancePaise: plan.allowancePaise || 0,
    pickupTime: data.pickupTime,
    pickupAddress: data.drivingOption === "driver" ? data.pickupAddress : "",
    note: data.note,
  });
  return booking.populate(carFields);
};

export const listMine = (userId) => Booking.find({ userId }).populate(carFields).sort({ startDate: -1 });

// Lists only show the first car photo, so the other photos are not sent.
const listCarFields = {
  path: "carId",
  select: { displayName: 1, registration: 1, images: { $slice: 1 }, locationId: 1 },
  populate: { path: "locationId", select: "name" },
};

export const listAll = async (query) => {
  const filter = {};
  if (query.status) filter.status = String(query.status);
  if (query.carId) filter.carId = String(query.carId);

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

  const sort = readSort(query, ["createdAt", "startDate", "endDate", "estimatedPaise", "status", "days"]);
  return pageOfQuery(Booking, filter, query, {
    sort,
    lean: true,
    populate: [listCarFields, { path: "userId", select: "name email phone" }],
  });
};

// Admin: one booking with customer and car details
export const getOne = async (id) => {
  const booking = await Booking.findById(id).populate([carFields, { path: "userId", select: "name email phone" }]);
  if (!booking) throw new ApiError(404, "Booking not found");
  return booking;
};

// Date ranges that are taken, so the website can grey them out
export const bookedDates = async (carId) => {
  const today = toDay(new Date().toISOString().slice(0, 10));
  const items = await Booking.find({ carId, status: { $ne: "cancelled" }, endDate: { $gte: today } })
    .select("startDate endDate")
    .sort({ startDate: 1 });
  return { items };
};

// Admin changes a booking status: confirmed, cancelled or completed
export const changeStatus = async (id, status) => {
  const booking = await Booking.findById(id);
  if (!booking) throw new ApiError(404, "Booking not found");

  // Bringing a cancelled booking back must not clash with another booking
  if (status !== "cancelled" && booking.status === "cancelled") {
    const clash = await Booking.findOne({
      _id: { $ne: booking._id },
      carId: booking.carId,
      status: { $ne: "cancelled" },
      startDate: { $lte: booking.endDate },
      endDate: { $gte: booking.startDate },
    });
    if (clash) throw new ApiError(409, "This car is already booked for some of these dates");
  }

  booking.status = status;
  await booking.save();
  return booking.populate([carFields, { path: "userId", select: "name email phone" }]);
};

function checkPerKmTrip(booking) {
  if (booking.pricingType !== "perKm") throw new ApiError(400, "Trip meter readings are only used for per-km bookings");
  if (booking.status === "cancelled") throw new ApiError(409, "This booking is cancelled");
  if (booking.status === "completed") throw new ApiError(409, "This trip is already completed");
}

// Admin starts a per-km trip: saves the odometer reading and a photo of the meter
export const startTrip = async (id, data, file) => {
  const booking = await findBooking(id);
  checkPerKmTrip(booking);
  if (!file) throw new ApiError(400, "Upload a photo of the meter");

  const image = await uploadImage(file, `trip-start-${booking._id}`, "uploads");
  const oldImage = booking.startMeterImage?.publicId ? booking.startMeterImage : null;

  booking.startOdometer = data.startOdometer;
  booking.startMeterImage = image;
  booking.tripStartedAt = booking.tripStartedAt || new Date();
  if (data.note) booking.tripNote = data.note;

  try {
    await booking.save();
  } catch (error) {
    await deleteImages([image]);
    throw error;
  }
  if (oldImage) await deleteImages([oldImage]);
  return populateBooking(booking);
};

// Admin ends a per-km trip: saves the end reading and meter photo, works out the kilometres and the amount to pay
export const endTrip = async (id, data, file) => {
  const booking = await findBooking(id);
  checkPerKmTrip(booking);
  if (!file) throw new ApiError(400, "Upload a photo of the meter at the end of the trip");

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
  booking.tripEndedAt = new Date();
  booking.status = "completed";
  if (data.note) booking.tripNote = data.note;

  try {
    await booking.save();
  } catch (error) {
    await deleteImages([image]);
    throw error;
  }
  return populateBooking(booking);
};

export const cancel = async (user, id) => {
  const booking = await Booking.findById(id);
  if (!booking) throw new ApiError(404, "Booking not found");

  const mine = String(booking.userId) === String(user._id);
  if (!mine && user.role !== ROLES.ADMIN) throw new ApiError(403, "You can only cancel your own booking");
  if (booking.status !== "confirmed") throw new ApiError(409, `This booking is already ${booking.status}`);
  if (booking.tripStartedAt && user.role !== ROLES.ADMIN) throw new ApiError(409, "This trip has already started and cannot be cancelled");

  booking.status = "cancelled";
  await booking.save();
  return booking.populate(carFields);
};

// Amount the customer has to pay: the final amount if the trip ended, otherwise the estimate
const amountDue = (booking) => {
  const base = booking.finalPaise !== null && booking.finalPaise !== undefined ? booking.finalPaise : booking.estimatedPaise;
  return base + (booking.extraRentPaise || 0) + (booking.penaltyPaise || 0);
};
const amountPaid = (booking) => booking.payments.reduce((sum, p) => sum + p.amountPaise, 0);

// Admin: record money received (cash or online)
export const addPayment = async (id, data) => {
  const booking = await findBooking(id);
  if (booking.status === "cancelled") throw new ApiError(409, "This booking is cancelled");

  const amountPaise = Math.round(data.amount * 100);
  const balance = amountDue(booking) - amountPaid(booking);

  // A per-km trip can still grow, so the limit is only checked once the final amount is known
  const finalKnown = booking.pricingType === "daily" || (booking.finalPaise !== null && booking.finalPaise !== undefined);
  if (finalKnown && amountPaise > balance) {
    throw new ApiError(400, "Amount is more than the balance due", {
      errors: [{ field: "amount", message: "Amount is more than the balance due" }],
    });
  }

  booking.payments.push({
    amountPaise,
    method: data.method,
    reference: data.reference || "",
    note: data.note || "",
  });
  await booking.save();
  return populateBooking(booking);
};

// Admin: remove a payment that was entered by mistake
export const removePayment = async (id, paymentId) => {
  const booking = await findBooking(id);
  const payment = booking.payments.id(paymentId);
  if (!payment) throw new ApiError(404, "Payment not found");

  payment.deleteOne();
  await booking.save();
  return populateBooking(booking);
};

// Default penalty for each extra day:
// daily plan = half of one day's rent, per-km plan = a flat Rs 500
const defaultPenaltyPaise = (booking) => (booking.pricingType === "daily" ? Math.round(booking.ratePaise / 2) : 50000);

// Admin: the car came back. If it is after the end date, every extra day costs one more day's rent
// (daily plan only, a per-km trip is already paid by the km) plus a penalty.
export const returnCar = async (id, data) => {
  const booking = await findBooking(id);
  if (booking.status === "cancelled") throw new ApiError(409, "This booking is cancelled");
  if (booking.pricingType === "perKm" && (booking.finalPaise === null || booking.finalPaise === undefined)) {
    throw new ApiError(409, "End the trip with the meter reading first");
  }

  const returnDate = toDay(data.returnDate);
  if (returnDate < booking.startDate) throw new ApiError(400, "Return date cannot be before the start date");

  const extraDays = Math.max(0, Math.round((returnDate - booking.endDate) / DAY));
  const penaltyPerDay = data.penaltyPerDay !== undefined ? Math.round(data.penaltyPerDay * 100) : defaultPenaltyPaise(booking);

  booking.returnedOn = returnDate;
  booking.extraDays = extraDays;
  booking.penaltyPerDayPaise = penaltyPerDay;
  booking.extraRentPaise = booking.pricingType === "daily" ? extraDays * booking.ratePaise : 0;
  booking.penaltyPaise = extraDays * penaltyPerDay;
  booking.status = "completed";
  await booking.save();
  return populateBooking(booking);
};
