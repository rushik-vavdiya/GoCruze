import { ApiError } from "../../utils/ApiError.js";
import { deleteImage } from "../../config/cloudinary.js";
import { pageOfQuery, readSort, searchRegex } from "../../utils/paginate.js";
import { sendMail } from "../../config/mailer.js";
import { Trip } from "./trip.model.js";
import { tripBookingMail, bookingRef } from "./trip.emails.js";
import { TripBooking } from "./tripbooking.model.js";
import * as events from "../notification/notification.events.js";
import { today as startOfToday } from "../work/work.report.js";

const active = { $ne: "cancelled" };

function present(trip) {
  const t = trip.toObject ? trip.toObject() : trip;
  const seatsLeft = Math.max(t.maxMembers - t.bookedMembers, 0);
  const endDate = new Date(t.startDate);
  endDate.setUTCDate(endDate.getUTCDate() + t.days - 1);
  const isFull = seatsLeft === 0;
  const isPast = new Date(t.startDate) < startOfToday();
  return {
    ...t,
    endDate,
    seatsLeft,
    isFull,
    isPast,
    isClosed: t.status === "closed" || isFull || isPast,
  };
}

async function notify(booking, trip) {
  try {
    await sendMail({ to: booking.email, ...tripBookingMail(booking, trip) });
  } catch (error) {
    console.error("Trip email failed:", error.message);
  }
}

async function findTrip(id) {
  const trip = await Trip.findById(id);
  if (!trip) {
    throw new ApiError(404, "Trip not found");
  }
  return trip;
}

export async function listPublic() {
  const trips = await Trip.find({ startDate: { $gte: startOfToday() } })
    .sort({ startDate: 1 })
    .lean();
  return { items: trips.map(present) };
}

export async function getOne(id) {
  return present(await findTrip(id));
}

export async function listAdmin(query) {
  const filter = {};
  const search = searchRegex(query.search);
  if (search) {
    filter.$or = [{ title: search }, { places: search }];
  }
  if (query.status === "open" || query.status === "closed") {
    filter.status = query.status;
  }

  const result = await pageOfQuery(Trip, filter, query, {
    sort: readSort(query, ["title", "startDate", "pricePerMember", "bookedMembers", "createdAt"], {
      startDate: -1,
    }),
    lean: true,
  });
  return { ...result, items: result.items.map(present) };
}

export async function stats() {
  const [openTrips, seats, bookings] = await Promise.all([
    Trip.countDocuments({
      status: "open",
      startDate: { $gte: startOfToday() },
      $expr: { $lt: ["$bookedMembers", "$maxMembers"] },
    }),
    Trip.aggregate([
      { $match: { startDate: { $gte: startOfToday() } } },
      { $group: { _id: null, booked: { $sum: "$bookedMembers" }, total: { $sum: "$maxMembers" } } },
    ]),
    TripBooking.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 }, revenue: { $sum: "$total" } } },
    ]),
  ]);

  const byStatus = {};
  for (const row of bookings) {
    byStatus[row._id] = row;
  }

  return {
    openTrips,
    bookedSeats: seats[0]?.booked || 0,
    totalSeats: seats[0]?.total || 0,
    pending: byStatus.pending?.count || 0,
    confirmed: byStatus.confirmed?.count || 0,
    cancelled: byStatus.cancelled?.count || 0,
    revenue: (byStatus.confirmed?.revenue || 0) + (byStatus.pending?.revenue || 0),
  };
}

export async function create(data) {
  if (data.startDate < startOfToday()) {
    throw new ApiError(400, "Choose a date that is not in the past", {
      errors: [{ field: "startDate", message: "Choose a date that is not in the past" }],
    });
  }
  return present(await Trip.create(data));
}

async function deleteRemovedImages(trip, data) {
  if (data.images) {
    const keep = new Set(data.images.map((image) => image.publicId));
    for (const old of trip.images) {
      if (old.publicId && !keep.has(old.publicId)) {
        await deleteImage(old.publicId);
      }
    }
  }

  const oldBanner = trip.banner?.publicId;
  if (data.banner !== undefined && oldBanner && oldBanner !== data.banner?.publicId) {
    await deleteImage(oldBanner);
  }
}

export async function update(id, data) {
  const trip = await findTrip(id);
  if (data.maxMembers !== undefined && data.maxMembers < trip.bookedMembers) {
    throw new ApiError(
      400,
      `${trip.bookedMembers} members have already booked. Members cannot be less than that.`
    );
  }
  await deleteRemovedImages(trip, data);
  Object.assign(trip, data);
  await trip.save();
  return present(trip);
}

export async function remove(id) {
  const trip = await findTrip(id);
  if (await TripBooking.exists({ trip: trip._id, status: active })) {
    throw new ApiError(
      409,
      "This trip has bookings. Cancel them first, or close the trip instead."
    );
  }

  const images = [...trip.images];
  if (trip.banner) {
    images.push(trip.banner);
  }
  for (const image of images) {
    await deleteImage(image.publicId);
  }

  await TripBooking.deleteMany({ trip: trip._id });
  await trip.deleteOne();
}

function takeSeats(tripId, members) {
  return Trip.findOneAndUpdate(
    {
      _id: tripId,
      status: "open",
      startDate: { $gte: startOfToday() },
      $expr: { $lte: [{ $add: ["$bookedMembers", members] }, "$maxMembers"] },
    },
    { $inc: { bookedMembers: members } },
    { new: true }
  );
}
function freeSeats(tripId, members) {
  return Trip.updateOne({ _id: tripId }, { $inc: { bookedMembers: -members } });
}

function seatError(trip) {
  const now = present(trip);
  if (now.isClosed) {
    return new ApiError(409, "Booking for this trip is closed.");
  }
  let word = "seats";
  if (now.seatsLeft === 1) {
    word = "seat";
  }
  return new ApiError(409, `Only ${now.seatsLeft} ${word} left on this trip.`);
}

export async function book(tripId, data, user) {
  const trip = await findTrip(tripId);
  const taken = await takeSeats(trip._id, data.members);
  if (!taken) {
    throw seatError(trip);
  }

  try {
    const booking = await TripBooking.create({
      ...data,
      trip: trip._id,
      user: user?._id,
      total: data.members * trip.pricePerMember,
    });
    notify(booking, trip);
    events.tripBooked(booking, trip);
    return { booking: { ...booking.toObject(), ref: bookingRef(booking) }, trip: present(taken) };
  } catch (error) {
    await freeSeats(trip._id, data.members);
    throw error;
  }
}

export async function listBookings(query) {
  const filter = {};
  if (/^[a-f\d]{24}$/i.test(query.trip || "")) {
    filter.trip = query.trip;
  }
  if (["pending", "confirmed", "cancelled"].includes(query.status)) {
    filter.status = query.status;
  }
  const search = searchRegex(query.search);
  if (search) {
    filter.$or = [{ name: search }, { email: search }, { phone: search }];
  }

  const result = await pageOfQuery(TripBooking, filter, query, {
    sort: readSort(query, ["createdAt", "members", "total", "name"], { createdAt: -1 }),
    populate: [{ path: "trip", select: "title startDate days" }],
    lean: true,
  });
  return { ...result, items: result.items.map((b) => ({ ...b, ref: bookingRef(b) })) };
}

async function findBooking(id) {
  const booking = await TripBooking.findById(id);
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  return booking;
}

async function writeStatus(booking, status) {
  const result = await TripBooking.updateOne(
    { _id: booking._id, status: booking.status },
    { $set: { status } }
  );
  return result.modifiedCount > 0;
}

export async function setBookingStatus(id, status) {
  const booking = await findBooking(id);
  const wasActive = booking.status !== "cancelled";
  const willBeActive = status !== "cancelled";

  const again = !wasActive && willBeActive;
  if (again) {
    const taken = await takeSeats(booking.trip, booking.members);
    if (!taken) {
      throw new ApiError(409, "There are not enough free seats left to bring this booking back.");
    }
  }

  const changed = booking.status !== status;
  if (changed) {
    const saved = await writeStatus(booking, status);
    if (!saved) {
      if (again) {
        await freeSeats(booking.trip, booking.members);
      }
      throw new ApiError(409, "This was just changed. Please look again.");
    }
  }

  if (wasActive && !willBeActive) {
    await freeSeats(booking.trip, booking.members);
  }
  booking.status = status;

  if (changed && status !== "pending") {
    const trip = await Trip.findById(booking.trip).lean();
    if (trip) {
      notify(booking, trip);
      events.tripStatusChanged(booking, trip);
    }
  }
  return { ...booking.toObject(), ref: bookingRef(booking) };
}

export async function removeBooking(id) {
  const booking = await findBooking(id);
  const gone = await TripBooking.findOneAndDelete({ _id: booking._id });
  if (gone && gone.status !== "cancelled") {
    await freeSeats(gone.trip, gone.members);
  }
}
