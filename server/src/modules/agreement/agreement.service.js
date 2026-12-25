import { ApiError } from "../../utils/ApiError.js";
import { ROLES } from "../../config/roles.js";
import { pageOfQuery, searchRegex } from "../../utils/paginate.js";
import { Booking } from "../booking/booking.model.js";
import { User } from "../user/user.model.js";
import { Car } from "../car/car.model.js";
import "../driver/driver.model.js";
import { Agreement, Signer, Terms } from "./agreement.model.js";
import { DEFAULT_TERMS, KINDS, KIND_NAMES } from "./agreement.terms.js";

export async function getTerms(kind) {
  const saved = await Terms.findOne({ kind }).lean();
  return {
    kind,
    name: KIND_NAMES[kind],
    version: saved?.version || 1,
    sections: saved?.sections?.length ? saved.sections : DEFAULT_TERMS[kind],
    updatedAt: saved?.updatedAt || null,
  };
}
export async function allTerms() {
  const list = await Promise.all(KINDS.map((kind) => getTerms(kind)));

  const all = {};
  for (const terms of list) {
    all[terms.kind] = terms;
  }
  return all;
}

export async function saveTerms(kind, sections, userId) {
  const now = await getTerms(kind);
  await Terms.findOneAndUpdate(
    { kind },
    { $set: { sections, version: now.version + 1, updatedBy: userId } },
    { upsert: true, runValidators: true }
  );
  return getTerms(kind);
}

export async function companySign() {
  return (await Signer.findOne({ key: "company" }).select("name signature -_id").lean()) || null;
}
export async function saveCompanySign(userId, { name, signature }) {
  await Signer.findOneAndUpdate(
    { key: "company" },
    { $set: { name, signature, updatedBy: userId } },
    { upsert: true, runValidators: true }
  );
  return companySign();
}

export async function checkAccepted(kind, accepted, version) {
  const terms = await getTerms(kind);
  if (!accepted) {
    throw new ApiError(400, "Please read and accept the rental agreement before booking", {
      code: "AGREEMENT_NEEDED",
      errors: [{ field: "agreed", message: "Accept the rental agreement" }],
    });
  }
  if (Number(version) !== terms.version) {
    throw new ApiError(
      409,
      "The rental rules were just updated. Please read and accept them again.",
      { code: "AGREEMENT_CHANGED" }
    );
  }
  return terms;
}

export function numberFor(bookingId, when = new Date()) {
  return `GC-${when.getFullYear()}-${String(bookingId).slice(-6).toUpperCase()}`;
}

export function fromTerms(booking, terms, acceptedAt) {
  return {
    number: numberFor(booking._id),
    bookingId: booking._id,
    userId: booking.userId,
    kind: booking.drivingOption,
    termsVersion: terms.version,
    sections: terms.sections,
    acceptedAt,
  };
}

const fill = [
  { path: "userId", select: "name email phone" },
  {
    path: "carId",
    select: "displayName registration images locationId",
    populate: { path: "locationId", select: "name address" },
  },
  { path: "driverId", select: "name" },
  { path: "deliverId", select: "name" },
];

export function detailsOf(b) {
  const car = b.carId || {};
  const user = b.userId || {};
  return {
    customerName: user.name || "",
    customerEmail: user.email || "",
    customerPhone: user.phone || "",
    car: car.displayName || "Car removed",
    registration: car.registration || "",
    pickupPoint: car.locationId?.name || "",
    startDate: b.startDate,
    endDate: b.endDate,
    days: b.days,
    pickupTime: b.pickupTime,
    pickupAddress: b.pickupAddress,
    drivingOption: b.drivingOption,
    driverName: b.driverId?.name || "",
    deliveredBy: b.deliverId?.name || "",
    pricingType: b.pricingType,
    ratePaise: b.ratePaise,
    estimatedPaise: b.estimatedPaise,
    allowancePaise: b.allowancePaise || 0,
    minimumBlockPaise: b.minimumBlockPaise || 0,
  };
}

export function statusOf(agreement, booking) {
  if (agreement?.customer?.signedAt) {
    return "signed";
  }
  if (booking?.status === "cancelled") {
    return "void";
  }
  if (!agreement) {
    return "none";
  }
  if (agreement.office?.signedAt) {
    return "issued";
  }
  if (agreement.acceptedAt) {
    return "accepted";
  }
  return "draft";
}

async function bookingFor(user, bookingId) {
  const booking = await Booking.findById(bookingId).populate(fill);
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (user.role !== ROLES.ADMIN && String(booking.userId?._id) !== String(user._id)) {
    throw new ApiError(403, "This is not your booking");
  }
  return booking;
}

async function draftFor(booking) {
  const terms = await getTerms(booking.drivingOption);
  return {
    number: numberFor(booking._id, booking.createdAt),
    kind: booking.drivingOption,
    termsVersion: terms.version,
    sections: terms.sections,
    acceptedAt: null,
  };
}

export async function getForBooking(user, bookingId) {
  const booking = await bookingFor(user, bookingId);
  const agreement = await Agreement.findOne({ bookingId }).lean();

  let doc = agreement;
  if (!doc) {
    doc = await draftFor(booking);
  }

  return {
    ...doc,
    title: KIND_NAMES[doc.kind],
    bookingId: String(booking._id),
    bookingStatus: booking.status,
    status: statusOf(agreement, booking),
    details: agreement?.details || detailsOf(booking),
  };
}

export async function officeSign(user, bookingId, { name, signature }) {
  const booking = await bookingFor(user, bookingId);
  if (booking.status === "cancelled") {
    throw new ApiError(409, "This booking is cancelled");
  }

  let agreement = await Agreement.findOne({ bookingId });
  if (agreement?.customer?.signedAt) {
    throw new ApiError(409, "The customer already signed. A signed agreement cannot be changed.");
  }

  if (!agreement) {
    const data = { ...booking.toObject(), userId: booking.userId?._id || booking.userId };
    const terms = await getTerms(booking.drivingOption);
    agreement = new Agreement(fromTerms(data, terms, null));
  }

  agreement.office = { name, signature, signedAt: new Date() };
  agreement.details = detailsOf(booking);
  await agreement.save();
  return getForBooking(user, bookingId);
}

export async function customerSign(user, bookingId, { method, signature, name }) {
  const booking = await bookingFor(user, bookingId);
  const isAdmin = user.role === ROLES.ADMIN;
  if (method === "paper" && !isAdmin) {
    throw new ApiError(403, "Only the office can record a paper signature");
  }
  if (booking.status === "cancelled") {
    throw new ApiError(409, "This booking is cancelled");
  }

  let drawn = signature;
  if (method === "paper") {
    drawn = "";
  }

  const customer = {
    name: name || booking.userId?.name || "",
    signature: drawn,
    signedAt: new Date(),
    method,
  };

  const saved = await Agreement.findOneAndUpdate(
    { bookingId, "office.signedAt": { $ne: null }, "customer.signedAt": null },
    { $set: { customer } }
  );
  if (!saved) {
    throw new ApiError(
      409,
      "The office has to sign first, and an agreement can be signed only once"
    );
  }
  return getForBooking(user, bookingId);
}

async function addSearch(filter, search) {
  const [users, cars] = await Promise.all([
    User.find({ $or: [{ name: search }, { email: search }, { phone: search }] }).select("_id"),
    Car.find({ $or: [{ displayName: search }, { registration: search }] }).select("_id"),
  ]);
  filter.$or = [
    { userId: { $in: users.map((x) => x._id) } },
    { carId: { $in: cars.map((x) => x._id) } },
  ];
}

async function bookingIds(match) {
  const rows = await Agreement.find(match).select("bookingId").lean();
  return rows.map((row) => row.bookingId);
}

async function addStatus(filter, status) {
  if (status === "signed") {
    filter._id = { $in: await bookingIds({ "customer.signedAt": { $ne: null } }) };
  }
  if (status === "issued") {
    const ids = await bookingIds({
      "office.signedAt": { $ne: null },
      "customer.signedAt": null,
    });
    filter._id = { $in: ids };
    filter.status = { $ne: "cancelled" };
  }
  if (status === "pending") {
    const ids = await bookingIds({ "office.signedAt": { $ne: null } });
    filter._id = { $nin: ids };
    filter.status = { $ne: "cancelled" };
  }
}

function byBookingId(agreements) {
  const map = {};
  for (const agreement of agreements) {
    map[String(agreement.bookingId)] = agreement;
  }
  return map;
}

function listRow(booking, agreement) {
  return {
    bookingId: booking._id,
    number: agreement?.number || numberFor(booking._id, booking.createdAt),
    kind: booking.drivingOption,
    customer: booking.userId?.name || "Account removed",
    phone: booking.userId?.phone || "",
    car: booking.carId?.displayName || "Car removed",
    startDate: booking.startDate,
    endDate: booking.endDate,
    bookingStatus: booking.status,
    status: statusOf(agreement, booking),
    acceptedAt: agreement?.acceptedAt || null,
  };
}

export async function list(query) {
  const filter = {};

  const search = searchRegex(query.search);
  if (search) {
    await addSearch(filter, search);
  }
  if (KINDS.includes(query.kind)) {
    filter.drivingOption = query.kind;
  }
  await addStatus(filter, query.status);

  const result = await pageOfQuery(Booking, filter, query, {
    sort: { createdAt: -1 },
    lean: true,
    populate: [
      { path: "userId", select: "name phone" },
      { path: "carId", select: "displayName registration" },
    ],
  });

  const bookingList = result.items.map((b) => b._id);
  const found = await Agreement.find({ bookingId: { $in: bookingList } })
    .select("-sections -office.signature -customer.signature")
    .lean();
  const agreements = byBookingId(found);

  const items = result.items.map((b) => listRow(b, agreements[String(b._id)]));
  return { ...result, items };
}

export async function stats() {
  const [bookings, rows] = await Promise.all([
    Booking.find({ status: { $ne: "cancelled" } })
      .select("_id")
      .lean(),
    Agreement.find({}).select("bookingId office.signedAt customer.signedAt").lean(),
  ]);

  const live = new Set(bookings.map((b) => String(b._id)));
  const done = new Set();
  let signed = 0;
  let issued = 0;

  for (const row of rows) {
    const id = String(row.bookingId);
    if (row.customer?.signedAt) {
      signed += 1;
    }
    if (row.office?.signedAt) {
      done.add(id);
      if (!row.customer?.signedAt && live.has(id)) {
        issued += 1;
      }
    }
  }

  let pending = 0;
  for (const id of live) {
    if (!done.has(id)) {
      pending += 1;
    }
  }

  return { signed, issued, pending };
}

export async function mine(userId) {
  const bookings = await Booking.find({ userId }).select("status").lean();
  const ids = bookings.map((b) => b._id);
  const rows = await Agreement.find({ bookingId: { $in: ids } })
    .select("bookingId acceptedAt office.signedAt customer.signedAt")
    .lean();
  const agreements = byBookingId(rows);

  const items = {};
  for (const booking of bookings) {
    const id = String(booking._id);
    items[id] = statusOf(agreements[id], booking);
  }
  return { items };
}
