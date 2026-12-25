import mongoose from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { Driver } from "../driver/driver.model.js";
import { Booking } from "./booking.model.js";
import { stepped } from "./booking.state.js";
import * as events from "../notification/notification.events.js";

const INDIA = 5.5 * 3600000;
function today() {
  return new Date(`${new Date(Date.now() + INDIA).toISOString().slice(0, 10)}T00:00:00.000Z`);
}
function showDay(date) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

const canWork = { verification: "verified", status: "active" };

function overlaps(job, booking) {
  return job.startDate <= booking.endDate && job.endDate >= booking.startDate;
}
function isRunning(job) {
  return (
    !job.tripEndedAt && !job.finishAskedAt && (!!job.tripStartedAt || job.startDate <= today())
  );
}

function checkBooking(booking) {
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (booking.drivingOption !== "driver" && !stepped(booking)) {
    throw new ApiError(400, "This is a self drive booking, it does not need a driver", {
      code: "SELF_DRIVE",
    });
  }
  if (booking.status !== "confirmed") {
    throw new ApiError(409, "You can choose a driver only for a confirmed booking", {
      code: "NOT_CONFIRMED",
    });
  }
  if (!stepped(booking)) {
    return;
  }
  if (!booking.papersOkAt) {
    throw new ApiError(409, "First check the licence and the ID of the customer", {
      code: "PAPERS_OPEN",
    });
  }
  if (booking.tripStartedAt) {
    throw new ApiError(409, "The customer already has the car", { code: "ALREADY_ADDED" });
  }
}

function showJob(job) {
  return {
    bookingId: job._id,
    car: job.carId?.displayName || "Car removed",
    startDate: job.startDate,
    endDate: job.endDate,
    late: job.endDate < today(),
  };
}

async function findJobs(drivers, booking) {
  const driverIds = drivers.map((driver) => driver._id);
  return Booking.find({
    _id: { $ne: booking._id },
    driverId: { $in: driverIds },
    status: "confirmed",
  })
    .select("driverId carId startDate endDate tripStartedAt tripEndedAt finishAskedAt")
    .populate("carId", "displayName")
    .sort({ startDate: 1 })
    .lean();
}

async function findStars(drivers) {
  const driverIds = drivers.map((driver) => driver._id);
  const rows = await Booking.aggregate([
    { $match: { driverId: { $in: driverIds }, "driverRating.stars": { $gte: 1 } } },
    { $group: { _id: "$driverId", average: { $avg: "$driverRating.stars" } } },
  ]);

  const stars = new Map();
  for (const row of rows) {
    stars.set(String(row._id), Math.round(row.average * 10) / 10);
  }
  return stars;
}

function stateOf(licenceExpiry, booking, busyJobs, ride) {
  if (licenceExpiry < booking.endDate) {
    return "licence";
  }
  if (busyJobs.length) {
    return "busy";
  }
  if (ride) {
    return "ride";
  }
  return "free";
}

// Best first
function compareDrivers(a, b) {
  const order = ["free", "ride", "busy", "licence"];

  const byState = order.indexOf(a.state) - order.indexOf(b.state);
  if (byState) {
    return byState;
  }
  const byNear = b.near - a.near;
  if (byNear) {
    return byNear;
  }
  const byJobs = a.jobCount - b.jobCount;
  if (byJobs) {
    return byJobs;
  }
  const byStars = (b.stars || 0) - (a.stars || 0);
  if (byStars) {
    return byStars;
  }
  return a.name.localeCompare(b.name);
}

export async function listDrivers(id) {
  const booking = await Booking.findById(id).populate("carId", "locationId").lean();
  checkBooking(booking);
  if (stepped(booking)) {
    booking.endDate = booking.startDate;
  }

  const drivers = await Driver.find(canWork)
    .select("name phone experienceYears licenceExpiry locationId")
    .populate("locationId", "name")
    .lean();
  const jobs = await findJobs(drivers, booking);
  const stars = await findStars(drivers);
  const carPlace = String(booking.carId?.locationId || "");

  const items = [];
  for (const { licenceExpiry, locationId, ...driver } of drivers) {
    const mine = jobs.filter((job) => String(job.driverId) === String(driver._id));
    const busyJobs = mine.filter((job) => overlaps(job, booking));
    const ride = mine.find(isRunning);

    let runningRide = null;
    if (ride) {
      runningRide = showJob(ride);
    }

    items.push({
      ...driver,
      location: locationId?.name || "",
      licenceExpiry,
      state: stateOf(licenceExpiry, booking, busyJobs, ride),
      stars: stars.get(String(driver._id)) || null,
      near: !!carPlace && String(locationId?._id) === carPlace,
      jobCount: mine.length,
      ride: runningRide,
      jobs: busyJobs.map(showJob),
    });
  }

  items.sort(compareDrivers);
  return { items };
}

export async function releaseJobs(driver) {
  await Driver.updateOne({ _id: driver._id }, { $set: { status: "unavailable" } });
  const jobs = await Booking.find({
    $or: [{ driverId: driver._id }, { deliverId: driver._id }],
    status: "confirmed",
    tripStartedAt: null,
    endDate: { $gte: today() },
  })
    .select("_id")
    .lean();
  for (const { _id } of jobs) {
    await setDriver(_id, null).catch((error) => {
      if (!(error instanceof ApiError)) {
        throw error;
      }
    });
  }
  if (jobs.length) {
    events.jobsWithoutDriver(driver, jobs.length);
  }
  return jobs.length;
}

export async function setDriver(id, driverId) {
  let result;
  await mongoose.connection.transaction(async (session) => {
    const booking = await Booking.findById(id).session(session);
    checkBooking(booking);
    const self = stepped(booking);
    const until = self ? booking.startDate : booking.endDate;

    if (driverId) {
      const driver = await Driver.findOneAndUpdate(
        { _id: driverId, ...canWork },
        { $inc: { calendarRevision: 1 } },
        { session, returnDocument: "after" }
      );
      if (!driver) {
        throw new ApiError(409, "This driver cannot take trips now", {
          code: "DRIVER_NOT_AVAILABLE",
        });
      }
      if (driver.licenceExpiry < until) {
        throw new ApiError(
          409,
          `${driver.name}'s licence ends on ${showDay(driver.licenceExpiry)}, before this trip is over`,
          { code: "DRIVER_LICENCE" }
        );
      }

      const job = await Booking.findOne({
        _id: { $ne: booking._id },
        driverId: driver._id,
        status: "confirmed",
        startDate: { $lte: until },
        endDate: { $gte: booking.startDate },
      })
        .session(session)
        .populate("carId", "displayName");
      if (job) {
        throw new ApiError(
          409,
          `${driver.name} already has a job on these dates: ${job.carId?.displayName || "a car"}, ${showDay(job.startDate)} to ${showDay(job.endDate)}`,
          { code: "DRIVER_BUSY" }
        );
      }
    }

    if (self) {
      const before = booking.deliverId;
      booking.deliverId = driverId || null;
      await booking.save({ session });
      result = { booking, before };
      return;
    }

    const before = booking.driverId;
    if (String(before || "") !== String(driverId || "")) {
      booking.driverId = driverId || null;
      booking.driverChosenAt = driverId ? new Date() : null;
      const fresh = !booking.tripStartedAt;
      if (fresh) {
        Object.assign(booking, { startOkAt: null, startNote: "" });
      }
      booking.driverRating = undefined;
      await booking.save({ session });
      if (fresh) {
        await Booking.updateOne(
          { _id: booking._id },
          { $pull: { proofs: { by: "driver" } } },
          { session }
        );
      }
    }
    result = { booking, before };
  });
  return result;
}
