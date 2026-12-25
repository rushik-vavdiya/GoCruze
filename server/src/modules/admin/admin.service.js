import { ApiError } from "../../utils/ApiError.js";
import { User } from "../user/user.model.js";
import { ROLES, ROLE_LIST } from "../../config/roles.js";
import { closeLive } from "../../live.js";
import { Session } from "../auth/session.model.js";
import { Notification, PushDevice } from "../notification/notification.model.js";
import { readSort } from "../../utils/paginate.js";
import { Car } from "../car/car.model.js";
import { Booking } from "../booking/booking.model.js";
import { Driver } from "../driver/driver.model.js";
import { matchOf } from "../booking/booking.match.js";
import { startWaits } from "../booking/booking.state.js";
import { countSteps, matchFields } from "../booking/booking.service.js";
import { releaseJobs } from "../booking/booking.drivers.js";
import { Document } from "../document/document.model.js";
import { Help } from "../help/help.model.js";
import { Message } from "../message/message.model.js";
import "../location/location.model.js";

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getStats() {
  const [total, byRole, verified, blocked] = await Promise.all([
    User.countDocuments(),
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    User.countDocuments({ isEmailVerified: true }),
    User.countDocuments({ isActive: false }),
  ]);

  const roles = {};
  for (const row of byRole) {
    roles[row._id] = row.count;
  }

  return {
    total,
    users: roles[ROLES.USER] || 0,
    drivers: roles[ROLES.DRIVER] || 0,
    admins: roles[ROLES.ADMIN] || 0,
    verified,
    blocked,
  };
}

export async function listUsers(query) {
  const page = Math.max(1, Number.parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit) || 10));
  const sort = readSort(query, ["name", "email", "createdAt", "role", "lastLoginAt"]);

  const filter = {};
  if (ROLE_LIST.includes(query.role)) {
    filter.role = query.role;
  }
  if (query.status === "active") {
    filter.isActive = true;
  }
  if (query.status === "blocked") {
    filter.isActive = false;
  }
  if (typeof query.search === "string" && query.search.trim()) {
    const search = new RegExp(escapeRegex(query.search.trim().slice(0, 50)), "i");
    filter.$or = [{ name: search }, { email: search }, { phone: search }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return { users, items: users, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) };
}

async function findOtherUser(adminId, userId) {
  if (String(adminId) === String(userId)) {
    throw new ApiError(400, "You cannot change your own account here");
  }
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  return user;
}

export async function updateRole(adminId, userId, role) {
  const user = await findOtherUser(adminId, userId);
  const driver = await Driver.findOne({ userId: user._id });
  if (role === ROLES.DRIVER && driver?.verification !== "verified") {
    throw new ApiError(
      409,
      "A driver needs a checked licence. Ask this person to apply at Drive with us, then approve the application.",
      { code: "NOT_A_DRIVER" }
    );
  }
  user.role = role;
  await user.save();
  if (driver && role !== ROLES.DRIVER) {
    await releaseJobs(driver);
  }
  closeLive(user._id);
  await Session.deleteMany({ user: user._id });
  await Promise.all([
    Notification.deleteMany({ user: user._id }),
    PushDevice.deleteMany({ user: user._id }),
  ]);
  return user;
}

export async function updateStatus(adminId, userId, isActive) {
  const user = await findOtherUser(adminId, userId);
  user.isActive = isActive;
  await user.save();

  if (isActive) {
    return user;
  }

  closeLive(user._id);
  const driver = await Driver.findOne({ userId: user._id });
  if (driver) {
    await releaseJobs(driver);
  }
  await Promise.all([
    Session.deleteMany({ user: user._id }),
    PushDevice.deleteMany({ user: user._id }),
  ]);
  return user;
}

export async function getWaiting() {
  const [bookings, drivers, documents, help] = await Promise.all([
    countSteps(),
    Driver.countDocuments({ verification: "pending" }),
    Document.countDocuments({ reviewStatus: "pending", ownerType: { $ne: "user" } }),
    Help.countDocuments({ open: true }),
  ]);
  return { ...bookings, drivers, documents, help };
}

async function safe(promise, fallback) {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

function dashboardBooking(booking) {
  const { proofs, proofCheck, ...rest } = booking;

  let proofWrong = false;
  if (rest.status !== "cancelled") {
    proofWrong = matchOf({ ...rest, proofs, proofCheck })?.state === "check";
  }

  return {
    ...rest,
    startWaits: startWaits({ ...rest, proofs }),
    proofWrong,
  };
}

const dashboardFields =
  "status createdAt startDate endDate estimatedPaise finalPaise carId userId drivingOption driverId tripStartedAt finishAskedAt finishByAdmin finishByCustomer startOkAt agreedAt papers.licence.state papers.idProof.state papersOkAt deliverId backAt payments.amountPaise extraRentPaise penaltyPaise fuel.settle ";

export async function getDashboard() {
  const carQuery = Car.find({}, "status availability").lean();
  const bookingQuery = Booking.find({}, dashboardFields + matchFields)
    .sort({ createdAt: -1 })
    .populate({
      path: "carId",
      select: { displayName: 1, registration: 1, images: { $slice: 1 } },
    })
    .populate({ path: "userId", select: "name" })
    .lean();
  const messageQuery = Message.find({ status: "new" }).sort({ createdAt: -1 }).limit(5).lean();

  const [
    cars,
    bookings,
    pendingDrivers,
    pendingDocuments,
    messageItems,
    messageTotal,
    userStats,
    drivers,
  ] = await Promise.all([
    safe(carQuery, []),
    safe(bookingQuery, []),
    safe(Driver.countDocuments({ verification: "pending" }), 0),
    safe(Document.countDocuments({ reviewStatus: "pending", ownerType: { $ne: "user" } }), 0),
    safe(messageQuery, []),
    safe(Message.countDocuments({ status: "new" }), 0),
    safe(getStats(), null),
    safe(Driver.find({}, "status verification").lean(), []),
  ]);

  return {
    cars,
    bookings: bookings.map(dashboardBooking),
    pendingDrivers,
    pendingDocuments,
    messages: { items: messageItems, total: messageTotal },
    userStats,
    drivers,
  };
}
