import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import { connectDatabase } from "../src/config/database.js";
import { deleteImage } from "../src/config/cloudinary.js";
import { User } from "../src/modules/user/user.model.js";
import { Driver } from "../src/modules/driver/driver.model.js";
import { Document } from "../src/modules/document/document.model.js";
import { Car } from "../src/modules/car/car.model.js";
import { Location } from "../src/modules/location/location.model.js";
import { Booking } from "../src/modules/booking/booking.model.js";
import { perKmPrice } from "../src/modules/booking/booking.service.js";
import { Message } from "../src/modules/message/message.model.js";
import { Trip } from "../src/modules/trip/trip.model.js";
import { TripBooking } from "../src/modules/trip/tripbooking.model.js";
import { makeDocumentSvg } from "./seed-data/document-image.js";
import { personPaper, carPaper } from "./seed-data/document-details.js";
import * as demo from "./seed-data/demo.js";

function has(flag) {
  return process.argv.includes(flag);
}
const dryRun = has("--dry-run");
const DAY = 86400000;
const now = new Date();
const today = new Date(`${now.toISOString().slice(0, 10)}T00:00:00.000Z`);
function inDays(days, hours = 0) {
  return new Date(today.getTime() + days * DAY + hours * 3600000);
}
function notLater(date) {
  return date > now ? new Date(now.getTime() - 3600000) : date;
}

const PREFIX = "5a3de0";
function idFor(key) {
  return new mongoose.Types.ObjectId(
    PREFIX + crypto.createHash("sha1").update(key).digest("hex").slice(0, 18)
  );
}
const mine = {
  _id: {
    $gte: new mongoose.Types.ObjectId(PREFIX + "0".repeat(18)),
    $lte: new mongoose.Types.ObjectId(PREFIX + "f".repeat(18)),
  },
};
function emailOf(name) {
  return `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`;
}

function upload(svg, name, folder = "documents") {
  return new Promise((resolve, reject) => {
    const options = {
      folder,
      format: "jpg",
      quality: 88,
      filename_override: name,
      use_filename: true,
      unique_filename: true,
    };
    cloudinary.uploader
      .upload_stream(options, (error, result) =>
        error
          ? reject(new Error(error.message))
          : resolve({ url: result.secure_url, publicId: result.public_id })
      )
      .end(Buffer.from(svg));
  });
}

async function inGroups(list, work, size = 6) {
  for (let i = 0; i < list.length; i += size) {
    await Promise.all(list.slice(i, i + size).map(work));
  }
}

async function add(Model, records, beforeSave) {
  const old = new Set(
    (
      await Model.find({ _id: { $in: records.map((r) => r._id) } })
        .select("_id")
        .lean()
    ).map((r) => String(r._id))
  );
  const fresh = records.filter((r) => !old.has(String(r._id)));
  for (const record of fresh) {
    await new Model(record).validate();
  }
  console.log(
    `${Model.modelName.padEnd(12)} ${dryRun ? "would add" : "added"} ${fresh.length}, already there ${old.size}`
  );
  if (dryRun || !fresh.length) {
    return [];
  }
  if (beforeSave) {
    await inGroups(fresh, beforeSave);
  }
  await Model.collection.insertMany(
    fresh.map((r) => {
      const { _draw, ...data } = r;
      return {
        ...new Model(data).toObject(),
        createdAt: r.createdAt,
        updatedAt: r.updatedAt || r.createdAt,
      };
    })
  );
  return fresh;
}

function buildBooking(
  [key, who, plate, pricingType, drivingOption, start, days, status, more],
  people,
  cars
) {
  const car = cars[plate];
  const plan = car?.plans.find(
    (p) => p.isActive && p.pricingType === pricingType && p.drivingOption === drivingOption
  );
  if (!plan) {
    throw new Error(`${plate} has no ${pricingType} ${drivingOption} price`);
  }
  const perKm = pricingType === "perKm";
  const allowancePaise = plan.allowancePaise || 0;
  const price = {
    ratePaise: plan.ratePaise,
    minimumBlockPaise: perKm ? plan.minimumBlockPaise || plan.ratePaise : 0,
    allowancePaise,
    days,
  };
  const estimatedPaise = perKm
    ? perKmPrice(price, more.km).total
    : days * (plan.ratePaise + allowancePaise);
  const createdAt = notLater(inDays(Math.min(start, 0) - 3 - (key.charCodeAt(2) % 5), 9));
  const b = {
    _id: idFor(key),
    userId: people[who]._id,
    carId: car._id,
    startDate: inDays(start),
    endDate: inDays(start + days - 1),
    drivingOption,
    pricingType,
    ...price,
    estimatedPaise,
    estimatedKm: more.km || 0,
    status,
    note: more.note || "",
    pickupAddress: more.address || "",
    pickupTime: ["09:00", "10:00", "07:30"][key.charCodeAt(2) % 3],
    tripNote: more.tripNote || "",
    createdAt,
    updatedAt: status === "completed" ? inDays(start + days - 1 + (more.back || 0), 13) : createdAt,
  };
  let due = estimatedPaise;
  if (perKm && more.meter && (more.started || status === "completed")) {
    b.startOdometer = more.meter;
    b.tripStartedAt = inDays(start, 4);
  }
  if (status === "completed") {
    b.tripEndedAt = inDays(start + days - 1 + (more.back || 0), 13);
    if (perKm) {
      b.endOdometer = more.meter + more.drove;
      b.actualKm = more.drove;
      b.finalPaise = due = perKmPrice(price, more.drove).total;
    }
    if (more.back !== undefined) {
      const penalty = perKm ? 50000 : Math.round(plan.ratePaise / 2);
      Object.assign(b, {
        returnedOn: inDays(start + days - 1 + more.back),
        extraDays: more.back,
        penaltyPerDayPaise: penalty,
        extraRentPaise: perKm ? 0 : more.back * plan.ratePaise,
        penaltyPaise: more.back * penalty,
      });
      due += b.extraRentPaise + b.penaltyPaise;
    }
  }
  let left = due;
  let totalShare = 0;
  for (const pay of more.pay) {
    totalShare += pay[1];
  }

  b.payments = more.pay.map(([method, part], i) => {
    const isLast = i === more.pay.length - 1;
    let amountPaise = Math.round((due * part) / 10000) * 10000;
    if (part === 1 || (isLast && totalShare > 0.99)) {
      amountPaise = left;
    }
    left -= amountPaise;

    let reference = "";
    if (method === "online") {
      const hash = crypto
        .createHash("sha1")
        .update(key + i)
        .digest("hex")
        .slice(0, 10);
      reference = `UPI ${parseInt(hash, 16)}`.slice(0, 16);
    }
    return {
      _id: idFor(`${key} pay ${i}`),
      amountPaise,
      method,
      reference,
      note: i === 0 && more.pay.length > 1 ? "Advance" : "",
      paidAt: i ? notLater(b.updatedAt) : createdAt,
    };
  });
  return b;
}

async function addAll() {
  const [locations, carList, admin, trips] = await Promise.all([
    Location.find().lean(),
    Car.find().lean(),
    User.findOne({ role: "admin" }).lean(),
    Trip.find().lean(),
  ]);
  if (!admin) {
    throw new Error("No admin account found. Run npm run create-admin first.");
  }
  const cars = Object.fromEntries(carList.map((c) => [c.registration, c]));

  const password = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 12);
  const people = {};
  const person = (key, name, i, daysAgo, role, more = {}) => {
    people[key] = {
      _id: idFor(`user ${key}`),
      name,
      email: emailOf(name),
      phone: `+9190000003${String(i).padStart(2, "0")}`,
      password,
      role,
      isEmailVerified: true,
      lastLoginAt: notLater(inDays(-(i % 6), 6)),
      createdAt: inDays(-daysAgo, 5),
      ...more,
    };
    return people[key];
  };
  const users = [
    ...demo.customers.map(([key, name, daysAgo, { city, ...more }], i) =>
      Object.assign(person(key, name, i + 1, daysAgo, "user", more))
    ),
    ...demo.drivers.map(([key, name, , , , , check], i) =>
      person(key, name, i + 41, 90 - i * 12, check === "verified" ? "driver" : "user")
    ),
  ];
  const cityOf = Object.fromEntries(demo.customers.map(([key, , , more]) => [key, more.city]));
  const drivers = demo.drivers.map(
    (
      [key, name, licenceNumber, licenceExpiry, experienceYears, place, verification, more = {}],
      i
    ) => {
      const locationId = locations.find((l) => l.name === place)?._id;
      if (!locationId) {
        throw new Error(`No pickup point called ${place}`);
      }
      return {
        _id: idFor(`driver ${key}`),
        userId: people[key]._id,
        name,
        phone: people[key].phone,
        licenceNumber,
        licenceExpiry: new Date(licenceExpiry),
        locationId,
        experienceYears,
        verification,
        status: verification === "verified" ? "active" : "unavailable",
        createdAt: inDays(-(89 - i * 12), 7),
        ...more,
        key,
      };
    }
  );

  const papers = [
    ...demo.personPapers.map(([key, kind, reviewStatus, more = {}], i) => {
      const driver = drivers.find((d) => d.key === key);
      const expiresAt =
        kind === "licence" ? driver?.licenceExpiry || new Date(more.expiresAt) : undefined;
      const paper = personPaper(kind, people[key], {
        licenceNumber: driver?.licenceNumber || more.licenceNumber,
        expiresAt,
        city: cityOf[key],
      });
      return {
        _id: idFor(`paper ${key} ${kind}`),
        ownerType: driver ? "driver" : "user",
        ownerId: driver?._id || people[key]._id,
        kind,
        reviewStatus,
        rejectReason: more.reason || "",
        expiresAt,
        uploadedBy: people[key]._id,
        createdAt: reviewStatus === "pending" ? inDays(-(i % 4) - 1, 8) : inDays(-20 - i, 8),
        _draw: [kind, paper, /blurry/i.test(more.reason || "")],
      };
    }),
    ...demo.carPapers.map(([plate, kind, reviewStatus, end], i) => {
      if (!cars[plate]) {
        throw new Error(`No car with number plate ${plate}`);
      }
      return {
        _id: idFor(`paper ${plate} ${kind}`),
        ownerType: "car",
        ownerId: cars[plate]._id,
        kind,
        reviewStatus,
        expiresAt: new Date(end),
        uploadedBy: admin._id,
        createdAt: reviewStatus === "pending" ? inDays(-(i % 3) - 1, 7) : inDays(-40 - i, 7),
        _draw: [kind, carPaper(cars[plate], { expiresAt: end }), false],
      };
    }),
  ].map((p) => ({ ...p, file: { url: "pending", publicId: "" } }));

  const saved = new Set((await Booking.find(mine).select("_id").lean()).map((b) => String(b._id)));
  const bookings = [];
  for (const b of demo.bookings.map((row) => buildBooking(row, people, cars))) {
    const lastDay = new Date(b.endDate.getTime() + (b.extraDays || 0) * DAY);
    const taken =
      !saved.has(String(b._id)) &&
      b.status !== "cancelled" &&
      (await Booking.exists({
        carId: b.carId,
        status: { $ne: "cancelled" },
        startDate: { $lte: lastDay },
        endDate: { $gte: b.startDate },
      }));
    if (taken) {
      console.log(
        `Left out, dates taken: ${carList.find((c) => String(c._id) === String(b.carId)).displayName}`
      );
    } else {
      bookings.push(b);
    }
  }

  const messages = demo.messages.map(([key, name, topic, hoursAgo, status, message, answer], i) => {
    const known = Object.values(people).find((p) => p.name === name);
    const createdAt = new Date(now.getTime() - hoursAgo * 3600000);
    const sentAt = new Date(createdAt.getTime() + 5 * 3600000);
    return {
      _id: idFor(key),
      name,
      email: emailOf(name),
      phone: known?.phone || `+9190000003${70 + i}`,
      topic,
      message,
      status,
      createdAt,
      updatedAt: answer ? sentAt : createdAt,
      replies: answer
        ? [
            {
              _id: idFor(`${key} answer`),
              subject: `Re: your message to us (${topic})`,
              body: answer,
              sentBy: admin._id,
              sentAt,
            },
          ]
        : [],
    };
  });

  const seats = demo.tripBookings.map(
    ([key, word, name, who, members, daysAgo, status, note], i) => {
      const trip = trips.find((t) => t.title.includes(word));
      if (!trip) {
        throw new Error(`No group trip with "${word}" in its name`);
      }
      return {
        _id: idFor(key),
        trip: trip._id,
        user: who ? people[who]._id : undefined,
        name,
        email: emailOf(name),
        phone: who ? people[who].phone : `+9190000003${85 + i}`,
        members,
        total: members * trip.pricePerMember,
        note,
        status,
        createdAt: notLater(inDays(-daysAgo, 6)),
      };
    }
  );

  const taken = await User.find({
    _id: { $nin: users.map((u) => u._id) },
    $or: [
      { email: { $in: users.map((u) => u.email) } },
      { phone: { $in: users.map((u) => u.phone) } },
    ],
  })
    .select("email")
    .lean();
  if (taken.length) {
    throw new Error(`Already used by another account: ${taken.map((u) => u.email).join(", ")}`);
  }

  await add(User, users);
  await add(
    Driver,
    drivers.map(({ key, ...d }) => d)
  );
  const savedPapers = await add(Document, papers, async (p) => {
    p.file = await upload(
      makeDocumentSvg(p._draw[0], p._draw[1], { blurry: p._draw[2] }),
      `sample-${p.kind}`
    );
  });
  for (const p of savedPapers) {
    if (p.ownerType === "driver") {
      await Driver.updateOne({ _id: p.ownerId }, { $addToSet: { documentIds: p._id } });
    }
    if (p.ownerType === "car") {
      await Car.updateOne({ _id: p.ownerId }, { $addToSet: { documentIds: p._id } });
    }
  }
  await add(Booking, bookings, async (b) => {
    const photo = (reading, time) =>
      upload(
        makeDocumentSvg("meter", {
          reading: String(reading).padStart(6, "0"),
          time,
          fuel: 3 + (reading % 5),
        }),
        "sample-meter",
        "uploads"
      );
    if (b.startOdometer) {
      b.startMeterImage = await photo(b.startOdometer, "9:42 am");
    }
    if (b.endOdometer) {
      b.endMeterImage = await photo(b.endOdometer, "6:31 pm");
    }
  });
  await add(Message, messages);
  for (const s of await add(TripBooking, seats)) {
    if (s.status !== "cancelled") {
      await Trip.updateOne({ _id: s.trip }, { $inc: { bookedMembers: s.members } });
    }
  }
}

async function redraw() {
  const old = await Document.find({
    _id: { $not: { $gte: mine._id.$gte, $lte: mine._id.$lte } },
    "file.publicId": /^documents\/sample-/,
    "file.url": /\.png$/,
  });
  console.log(
    `Older sample papers ${dryRun ? "that would get" : "that get"} the new design: ${old.length}`
  );
  if (dryRun) {
    return;
  }
  await inGroups(old, async (doc) => {
    let paper;
    if (doc.ownerType === "car") {
      const car = await Car.findById(doc.ownerId).lean();
      if (!car) {
        return;
      }
      paper = carPaper(car, { expiresAt: doc.expiresAt });
    } else {
      const driver = doc.ownerType === "driver" ? await Driver.findById(doc.ownerId).lean() : null;
      const user = await User.findById(driver?.userId || doc.ownerId).lean();
      if (!user) {
        return;
      }
      const known = {
        "aarav.sharma@example.com": "KA0320180023456",
        "priya.nair@example.com": "MH0120190034567",
        "sneha.iyer@example.com": "TN0920170045678",
      };
      paper = personPaper(doc.kind, user, {
        licenceNumber: driver?.licenceNumber || known[user.email],
        expiresAt: doc.expiresAt,
      });
    }
    const file = await upload(
      makeDocumentSvg(doc.kind, paper, { blurry: /blurry/i.test(doc.rejectReason) }),
      `sample-${doc.kind}`
    );
    await Document.updateOne({ _id: doc._id }, { $set: { file } }, { timestamps: false });
  });
}

async function removeAll() {
  const [papers, bookings, seats] = await Promise.all([
    Document.find(mine).lean(),
    Booking.find(mine).lean(),
    TripBooking.find(mine).lean(),
  ]);
  console.log(
    `${dryRun ? "Would remove" : "Removing"}: ${papers.length} papers, ${bookings.length} bookings, ${seats.length} trip bookings, ${await Message.countDocuments(mine)} messages, ${await Driver.countDocuments(mine)} drivers, ${await User.countDocuments(mine)} people`
  );
  if (dryRun) {
    return;
  }
  for (const s of seats) {
    if (s.status !== "cancelled") {
      await Trip.updateOne({ _id: s.trip }, { $inc: { bookedMembers: -s.members } });
    }
  }
  const ids = papers.map((p) => p._id);
  await Promise.all(
    [Car, Driver].map((Model) =>
      Model.updateMany({ documentIds: { $in: ids } }, { $pull: { documentIds: { $in: ids } } })
    )
  );
  await inGroups(
    [
      ...papers.map((p) => p.file),
      ...bookings.flatMap((b) => [b.startMeterImage, b.endMeterImage]),
    ].filter((f) => f?.publicId),
    (f) => deleteImage(f.publicId)
  );
  for (const Model of [Document, Booking, TripBooking, Message, Driver, User]) {
    await Model.deleteMany(mine);
  }
}

try {
  await connectDatabase();
  if (has("--remove")) {
    await removeAll();
  } else {
    await addAll();
    if (has("--redraw")) {
      await redraw();
    }
  }
  console.log(dryRun ? "Dry run: nothing was saved." : "Done.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
