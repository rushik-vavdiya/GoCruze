import { ApiError } from "../../utils/ApiError.js";
import { pageOfQuery, readSort, searchRegex } from "../../utils/paginate.js";
import { sendMail } from "../../config/mailer.js";
import { Wedding } from "./wedding.model.js";
import { weddingMail, weddingRef } from "./wedding.emails.js";
import * as events from "../notification/notification.events.js";
import { today } from "../work/work.report.js";

function present(booking) {
  const b = booking.toObject ? booking.toObject() : booking;
  return { ...b, ref: weddingRef(b) };
}

async function notify(booking) {
  try {
    await sendMail({ to: booking.email, ...weddingMail(booking) });
  } catch (error) {
    console.error("Wedding email failed:", error.message);
  }
}

async function find(id) {
  const booking = await Wedding.findById(id);
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  return booking;
}

export async function create(data, user) {
  const booking = await Wedding.create({ ...data, user: user?._id });
  notify(booking);
  events.weddingAsked(booking);
  return { ref: weddingRef(booking) };
}

export async function list(query) {
  const filter = {};
  if (["helicopter", "convoy"].includes(query.kind)) {
    filter.kind = query.kind;
  }
  if (["pending", "confirmed", "completed", "cancelled"].includes(query.status)) {
    filter.status = query.status;
  }
  if (query.when === "coming") {
    filter.date = { $gte: today() };
  }
  if (query.when === "past") {
    filter.date = { $lt: today() };
  }
  const search = searchRegex(query.search);
  if (search) {
    filter.$or = [
      { name: search },
      { email: search },
      { phone: search },
      { city: search },
      { place: search },
      { package: search },
    ];
  }

  const result = await pageOfQuery(Wedding, filter, query, {
    sort: readSort(query, ["createdAt", "date", "name"], { createdAt: -1 }),
    lean: true,
  });
  return { ...result, items: result.items.map(present) };
}

export async function stats() {
  const [rows, coming] = await Promise.all([
    Wedding.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          value: { $sum: { $ifNull: ["$finalPrice", 0] } },
          left: { $sum: { $max: [0, { $subtract: [{ $ifNull: ["$finalPrice", 0] }, "$paid"] }] } },
        },
      },
    ]),
    Wedding.countDocuments({ status: "confirmed", date: { $gte: today() } }),
  ]);

  const byStatus = {};
  for (const row of rows) {
    byStatus[row._id] = row;
  }

  function both(field) {
    return (byStatus.confirmed?.[field] || 0) + (byStatus.completed?.[field] || 0);
  }

  return {
    pending: byStatus.pending?.count || 0,
    confirmed: byStatus.confirmed?.count || 0,
    completed: byStatus.completed?.count || 0,
    cancelled: byStatus.cancelled?.count || 0,
    coming,
    revenue: both("value"),
    leftToPay: both("left"),
  };
}

async function withSameDay(booking) {
  return {
    ...present(booking),
    sameDay: await Wedding.countDocuments({
      _id: { $ne: booking._id },
      kind: booking.kind,
      date: booking.date,
      status: "confirmed",
    }),
  };
}

export async function getOne(id) {
  return withSameDay(await find(id));
}

export async function update(id, data) {
  const booking = await find(id);
  const before = booking.status;
  Object.assign(booking, data);
  if (booking.finalPrice !== null && booking.paid > booking.finalPrice) {
    throw new ApiError(400, "The paid amount is more than the final price.");
  }
  await booking.save();
  if (
    booking.status !== before &&
    ["confirmed", "cancelled"].includes(booking.status) &&
    before !== "completed"
  ) {
    notify(booking);
    events.weddingStatusChanged(booking);
  }
  return withSameDay(booking);
}

export async function remove(id) {
  const booking = await find(id);
  await booking.deleteOne();
}
