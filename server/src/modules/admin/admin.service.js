import { ApiError } from "../../utils/ApiError.js";
import { User } from "../user/user.model.js";
import { ROLES, ROLE_LIST } from "../../config/roles.js";
import { Session } from "../auth/session.model.js";
import { readSort } from "../../utils/paginate.js";
import { Car } from "../car/car.model.js";
import { Booking } from "../booking/booking.model.js";
import { Driver } from "../driver/driver.model.js";
import { Document } from "../document/document.model.js";
import { Message } from "../message/message.model.js";
import "../location/location.model.js";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getStats = async () => {
  const [total, byRole, verified, blocked] = await Promise.all([
    User.countDocuments(),
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    User.countDocuments({ isEmailVerified: true }),
    User.countDocuments({ isActive: false }),
  ]);
  const roles = Object.fromEntries(byRole.map((r) => [r._id, r.count]));
  return {
    total,
    users: roles[ROLES.USER] || 0,
    drivers: roles[ROLES.DRIVER] || 0,
    admins: roles[ROLES.ADMIN] || 0,
    verified,
    blocked,
  };
};

export const listUsers = async (query) => {
  const page = Math.max(1, Number.parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit) || 10));
  const sort = readSort(query, ["name", "email", "createdAt", "role", "lastLoginAt"]);

  const filter = {};
  if (ROLE_LIST.includes(query.role)) filter.role = query.role;
  if (query.status === "active") filter.isActive = true;
  if (query.status === "blocked") filter.isActive = false;
  if (typeof query.search === "string" && query.search.trim()) {
    const search = new RegExp(escapeRegex(query.search.trim().slice(0, 50)), "i");
    filter.$or = [{ name: search }, { email: search }, { phone: search }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);

  // `users` stays for older code; `items` matches the other lists
  return { users, items: users, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) };
};

const findOtherUser = async (adminId, userId) => {
  if (String(adminId) === String(userId)) {
    throw new ApiError(400, "You cannot change your own account here");
  }
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, "User not found");
  return user;
};

export const updateRole = async (adminId, userId, role) => {
  const user = await findOtherUser(adminId, userId);
  user.role = role;
  await user.save();
  await Session.deleteMany({ user: user._id }); // new role applies at next login
  return user;
};

export const updateStatus = async (adminId, userId, isActive) => {
  const user = await findOtherUser(adminId, userId);
  user.isActive = isActive;
  await user.save();
  if (!isActive) await Session.deleteMany({ user: user._id }); // kick out right away
  return user;
};

// Everything the dashboard shows, in ONE request. Small lean queries run together,
// and each part falls back to an empty value so one slow part cannot block the page.
export const getDashboard = async () => {
  const safe = (promise, fallback) => promise.catch(() => fallback);
  const [carRows, bookings, pendingDrivers, pendingDocuments, messageItems, messageTotal, userStats] = await Promise.all([
    safe(Car.find({}, "status availability").lean(), []),
    safe(
      Booking.find({}, "status createdAt startDate endDate estimatedPaise finalPaise carId userId")
        .sort({ createdAt: -1 })
        .populate({ path: "carId", select: { displayName: 1, registration: 1, images: { $slice: 1 } } })
        .populate({ path: "userId", select: "name" })
        .lean(),
      []
    ),
    safe(Driver.countDocuments({ verification: "pending" }), 0),
    safe(Document.countDocuments({ reviewStatus: "pending" }), 0),
    safe(Message.find({ status: "new" }).sort({ createdAt: -1 }).limit(5).lean(), []),
    safe(Message.countDocuments({ status: "new" }), 0),
    safe(getStats(), null),
  ]);
  return {
    cars: carRows,
    bookings,
    pendingDrivers,
    pendingDocuments,
    messages: { items: messageItems, total: messageTotal },
    userStats,
  };
};
