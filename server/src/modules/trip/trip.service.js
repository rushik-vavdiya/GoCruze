import { ApiError } from "../../utils/ApiError.js";
import { deleteImage } from "../../config/cloudinary.js";
import { pageOfQuery, readSort, searchRegex } from "../../utils/paginate.js";
import { sendMail } from "../../config/mailer.js";
import { Trip } from "./trip.model.js";
import { tripBookingMail, bookingRef } from "./trip.emails.js";
import { TripBooking } from "./tripbooking.model.js";

const startOfToday = () => new Date(new Date().setHours(0, 0, 0, 0));
const active = { $ne: "cancelled" };

// Adds the numbers the website needs: end date, seats left, and whether booking is closed.
const present = (trip) => {
  const t = trip.toObject ? trip.toObject() : trip;
  const seatsLeft = Math.max(t.maxMembers - t.bookedMembers, 0);
  const endDate = new Date(t.startDate);
  endDate.setDate(endDate.getDate() + t.days - 1);
  const isFull = seatsLeft === 0;
  const isPast = new Date(t.startDate) < startOfToday();
  return { ...t, endDate, seatsLeft, isFull, isPast, isClosed: t.status === "closed" || isFull || isPast };
};

// Emails must never break a booking: a failed email is only logged.
const notify = (booking, trip) =>
  sendMail({ to: booking.email, ...tripBookingMail(booking, trip) }).catch((error) => console.error("Trip email failed:", error.message));

const findTrip = async (id) => {
  const trip = await Trip.findById(id);
  if (!trip) throw new ApiError(404, "Trip not found");
  return trip;
};

// ---- Trips ----

// Public: trips that have not started yet, soonest first
export const listPublic = async () => {
  const trips = await Trip.find({ startDate: { $gte: startOfToday() } }).sort({ startDate: 1 }).lean();
  return { items: trips.map(present) };
};

export const getOne = async (id) => present(await findTrip(id));

// Admin: every trip, with search, sort and pages
export const listAdmin = async (query) => {
  const filter = {};
  const search = searchRegex(query.search);
  if (search) filter.$or = [{ title: search }, { places: search }];
  if (query.status === "open" || query.status === "closed") filter.status = query.status;

  const result = await pageOfQuery(Trip, filter, query, {
    sort: readSort(query, ["title", "startDate", "pricePerMember", "bookedMembers", "createdAt"], { startDate: -1 }),
    lean: true,
  });
  return { ...result, items: result.items.map(present) };
};

// Numbers for the top of the admin Trips page
export const stats = async () => {
  const [openTrips, seats, bookings] = await Promise.all([
    Trip.countDocuments({ status: "open", startDate: { $gte: startOfToday() }, $expr: { $lt: ["$bookedMembers", "$maxMembers"] } }),
    Trip.aggregate([{ $match: { startDate: { $gte: startOfToday() } } }, { $group: { _id: null, booked: { $sum: "$bookedMembers" }, total: { $sum: "$maxMembers" } } }]),
    TripBooking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 }, revenue: { $sum: "$total" } } }]),
  ]);
  const by = Object.fromEntries(bookings.map((b) => [b._id, b]));
  return {
    openTrips,
    bookedSeats: seats[0]?.booked || 0,
    totalSeats: seats[0]?.total || 0,
    pending: by.pending?.count || 0,
    confirmed: by.confirmed?.count || 0,
    revenue: (by.confirmed?.revenue || 0) + (by.pending?.revenue || 0), // cancelled bookings are not counted
  };
};

export const create = async (data) => present(await Trip.create(data));

export const update = async (id, data) => {
  const trip = await findTrip(id);
  if (data.maxMembers !== undefined && data.maxMembers < trip.bookedMembers) {
    throw new ApiError(400, `${trip.bookedMembers} members have already booked. Members cannot be less than that.`);
  }
  // Photos that were removed in the form are also removed from Cloudinary.
  if (data.images) {
    const keep = new Set(data.images.map((i) => i.publicId));
    for (const old of trip.images) if (old.publicId && !keep.has(old.publicId)) await deleteImage(old.publicId);
  }
  if (data.banner !== undefined && trip.banner?.publicId && trip.banner.publicId !== data.banner?.publicId) await deleteImage(trip.banner.publicId);
  Object.assign(trip, data);
  await trip.save();
  return present(trip);
};

export const remove = async (id) => {
  const trip = await findTrip(id);
  if (await TripBooking.exists({ trip: trip._id, status: active })) {
    throw new ApiError(409, "This trip has bookings. Cancel them first, or close the trip instead.");
  }
  for (const image of [...trip.images, ...(trip.banner ? [trip.banner] : [])]) await deleteImage(image.publicId);
  await TripBooking.deleteMany({ trip: trip._id });
  await trip.deleteOne();
};

// ---- Bookings ----

// Takes seats in one step, so two people can never book the last seat together.
const takeSeats = (tripId, members) =>
  Trip.findOneAndUpdate(
    { _id: tripId, status: "open", startDate: { $gte: startOfToday() }, $expr: { $lte: [{ $add: ["$bookedMembers", members] }, "$maxMembers"] } },
    { $inc: { bookedMembers: members } },
    { new: true }
  );
const freeSeats = (tripId, members) => Trip.updateOne({ _id: tripId }, { $inc: { bookedMembers: -members } });

export const book = async (tripId, data, user) => {
  const trip = await findTrip(tripId);
  const taken = await takeSeats(trip._id, data.members);
  if (!taken) {
    const now = present(trip);
    if (now.isClosed) throw new ApiError(409, "Booking for this trip is closed.");
    throw new ApiError(409, `Only ${now.seatsLeft} seat${now.seatsLeft === 1 ? "" : "s"} left on this trip.`);
  }
  try {
    const booking = await TripBooking.create({ ...data, trip: trip._id, user: user?._id, total: data.members * trip.pricePerMember });
    notify(booking, trip);
    return { booking: { ...booking.toObject(), ref: bookingRef(booking) }, trip: present(taken) };
  } catch (error) {
    await freeSeats(trip._id, data.members); // saving failed: give the seats back
    throw error;
  }
};

export const listBookings = async (query) => {
  const filter = {};
  if (/^[a-f\d]{24}$/i.test(query.trip || "")) filter.trip = query.trip;
  if (["pending", "confirmed", "cancelled"].includes(query.status)) filter.status = query.status;
  const search = searchRegex(query.search);
  if (search) filter.$or = [{ name: search }, { email: search }, { phone: search }];

  const result = await pageOfQuery(TripBooking, filter, query, {
    sort: readSort(query, ["createdAt", "members", "total", "name"], { createdAt: -1 }),
    populate: [{ path: "trip", select: "title startDate days" }],
    lean: true,
  });
  return { ...result, items: result.items.map((b) => ({ ...b, ref: bookingRef(b) })) };
};

const findBooking = async (id) => {
  const booking = await TripBooking.findById(id);
  if (!booking) throw new ApiError(404, "Booking not found");
  return booking;
};

export const setBookingStatus = async (id, status) => {
  const booking = await findBooking(id);
  const wasActive = booking.status !== "cancelled";
  const willBeActive = status !== "cancelled";

  if (wasActive && !willBeActive) await freeSeats(booking.trip, booking.members);
  if (!wasActive && willBeActive && !(await takeSeats(booking.trip, booking.members))) {
    throw new ApiError(409, "There are not enough free seats left to bring this booking back.");
  }
  const changed = booking.status !== status;
  booking.status = status;
  await booking.save();
  if (changed && status !== "pending") {
    const trip = await Trip.findById(booking.trip).lean();
    if (trip) notify(booking, trip);
  }
  return { ...booking.toObject(), ref: bookingRef(booking) };
};

export const removeBooking = async (id) => {
  const booking = await findBooking(id);
  if (booking.status !== "cancelled") await freeSeats(booking.trip, booking.members);
  await booking.deleteOne();
};
