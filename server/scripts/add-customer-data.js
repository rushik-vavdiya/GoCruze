import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import { connectDatabase } from "../src/config/database.js";
import { deleteImage } from "../src/config/cloudinary.js";
import { SAMPLE_CUSTOMERS, SAMPLE_DRIVERS } from "../src/config/sampleAccounts.js";
import { User } from "../src/modules/user/user.model.js";
import { Driver } from "../src/modules/driver/driver.model.js";
import { Document } from "../src/modules/document/document.model.js";
import { Car } from "../src/modules/car/car.model.js";
import { Location } from "../src/modules/location/location.model.js";
import { Booking } from "../src/modules/booking/booking.model.js";
import { perKmPrice } from "../src/modules/booking/booking.service.js";
import { Shift, Salary } from "../src/modules/work/work.model.js";
import { payOf } from "../src/modules/work/work.report.js";
import { Agreement, Signer } from "../src/modules/agreement/agreement.model.js";
import { detailsOf, getTerms, numberFor } from "../src/modules/agreement/agreement.service.js";
import { Message } from "../src/modules/message/message.model.js";
import { Review } from "../src/modules/review/review.model.js";
import { Trip } from "../src/modules/trip/trip.model.js";
import { TripBooking } from "../src/modules/trip/tripbooking.model.js";
import { Wedding } from "../src/modules/wedding/wedding.model.js";
import { makeDocumentSvg } from "./seed-data/document-image.js";
import { personPaper } from "./seed-data/document-details.js";
import { trips as tripList } from "./seed-data/trips.js";

function arg(flag) {
  return process.argv.includes(flag);
}
const dryRun = arg("--dry-run");
const givenPassword = process.argv.find((a) => a.startsWith("--password="))?.slice(11);
const DAY = 86400000;
const HOUR = 3600000;
const INDIA = 5.5 * HOUR;
const now = new Date();
const today = new Date(
  `${new Date(now.getTime() + INDIA).toISOString().slice(0, 10)}T00:00:00.000Z`
);
function day(n) {
  return new Date(today.getTime() + n * DAY);
}
function at(n, hour) {
  return new Date(Math.min(day(n).getTime() + hour * HOUR - INDIA, now.getTime() - 60000));
}
function iso(d) {
  return d.toISOString().slice(0, 10);
}

const PREFIX = "5a3de1";
function hex(key) {
  return crypto.createHash("sha1").update(key).digest("hex");
}
function idFor(key) {
  return new mongoose.Types.ObjectId(PREFIX + hex(key).slice(0, 18));
}
const mine = {
  _id: {
    $gte: new mongoose.Types.ObjectId(PREFIX + "0".repeat(18)),
    $lte: new mongoose.Types.ObjectId(PREFIX + "f".repeat(18)),
  },
};

function uploads() {
  return !!process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_CLOUD_NAME !== "none";
}
function upload(svg, name, folder = "documents") {
  if (!uploads()) {
    return Promise.resolve({ url: "/design/photos/cabin-day.webp", publicId: "" });
  }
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
function meterPhoto(km, hour) {
  return upload(
    makeDocumentSvg("meter", {
      reading: String(Math.round(km)).padStart(6, "0"),
      time: hour,
      fuel: 3 + (Math.round(km) % 5),
    }),
    "sample-meter",
    "uploads"
  );
}

function signature(name) {
  const bytes = Buffer.from(hex(name), "hex");
  let x = 40;
  let path = `M${x} 120`;
  for (let i = 0; i < 16; i += 2) {
    const up = 40 + (bytes[i] % 70);
    const step = 24 + (bytes[i + 1] % 34);
    path += ` C${x + step * 0.2} ${up} ${x + step * 0.9} ${up - 20} ${x + step * 0.6} ${115 + (bytes[i] % 20)} S${x + step} ${130} ${x + step} ${112}`;
    x += step;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 200" width="600" height="200"><path d="${path} q60 30 -${Math.round(x * 0.7)} 34" fill="none" stroke="#1a2a6c" stroke-width="3.5" stroke-linecap="round"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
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
    `${Model.modelName.padEnd(14)} ${dryRun ? "would add" : "added"} ${fresh.length}, already there ${old.size}`
  );
  if (dryRun || !fresh.length) {
    return [];
  }
  if (beforeSave) {
    for (let i = 0; i < fresh.length; i += 4) {
      await Promise.all(fresh.slice(i, i + 4).map(beforeSave));
    }
  }
  await Model.collection.insertMany(
    fresh.map((r) => ({
      ...new Model(r).toObject(),
      createdAt: r.createdAt || now,
      updatedAt: r.updatedAt || r.createdAt || now,
    }))
  );
  return fresh;
}

const DRIVER_RIDES = [
  ["completed", 1, "GJ01ME2409", -168, 3, { rating: [5, "Very polite and always on time."] }],
  ["completed", 2, "GJ01TF2410", -141, 4, { rating: [4, "Smooth highway drive."], fuel: 1 }],
  [
    "completed",
    3,
    "GJ01BM2407",
    -117,
    2,
    { perKm: 320, rating: [5, "Spotless car, excellent driving."] },
  ],
  [
    "completed",
    4,
    "GJ01TR1201",
    -96,
    3,
    { rating: [5, "Handled our family group very well."], fuel: 1 },
  ],
  [
    "completed",
    5,
    "GJ05HV2403",
    -74,
    2,
    { late: 1, rating: [4, "Good ride. We came back a day late."] },
  ],
  ["completed", 6, "GJ01AU2408", -55, 2, { perKm: 410 }],
  [
    "completed",
    7,
    "GJ01MS2404",
    -38,
    5,
    { rating: [5, "Knew every good stop on the way."], fuel: 1 },
  ],
  ["completed", 8, "GJ01TR1702", -21, 3, { rating: [3, "Pickup was a little late."] }],
  ["completed", 9, "GJ18KC2405", -9, 3, { rating: [5, "Safe driving through the ghats."] }],
  ["returning", 10, "GJ01TF2410", -3, 3, { fuel: 0 }],
  ["checking", 11, "GJ01MN2411", -2, 3, {}],
  ["running", 12, "GJ05HV2403", -1, 4, { fuel: 0 }],
  ["start", 13, "GJ01MS2404", 0, 3, {}],
  ["confirmed", 14, "GJ01ME2409", 5, 3, {}],
  ["confirmed", 15, "GJ01TR1702", 16, 4, {}],
  ["waiting", 16, "GJ01RR2412", 9, 2, {}],
  ["waiting", 17, "GJ01TR1201", 24, 3, {}],
  ["cancelled", 18, "GJ01BM2407", 12, 2, { advance: true }],
  ["cancelled", 19, "GJ01AU2408", -30, 1, {}],
];
const SELF_RIDES = [
  ["completed", 20, "GJ01AB1234", -159, 3, {}],
  ["completed", 1, "GJ06GH4567", -126, 4, { fuel: 1 }],
  ["completed", 3, "GJ27NP7890", -88, 2, { perKm: 260 }],
  [
    "completed",
    5,
    "GJ18LM6789",
    -63,
    3,
    { damage: "Scratch on the rear bumper. The customer pays the repair as per the agreement." },
  ],
  ["completed", 8, "GJ03EF3456", -44, 2, { late: 1 }],
  ["completed", 11, "GJ15UV0123", -16, 4, { fuel: 1 }],
  ["returning", 2, "GJ10ST9012", -3, 3, {}],
  ["running", 4, "GJ01JK5678", -1, 4, { fuel: 0 }],
  ["confirmed", 6, "GJ05CD2345", 0, 2, {}],
  ["confirmed", 7, "GJ07QR8901", 6, 3, {}],
  ["bring", 9, "GJ01HY2401", 4, 2, {}],
  ["papers", 12, "GJ01TA2402", 7, 3, {}],
  ["papers", 15, "GJ01MG2406", 13, 2, {}],
  ["papersAgain", 17, "GJ01AB1234", 8, 2, {}],
  ["cancelled", 19, "GJ18LM6789", 20, 3, { advance: true }],
];
const ADDRESSES = [
  "14 Prahlad Nagar Road, Ahmedabad",
  "Sunrise Residency, Adajan, Surat",
  "Alkapuri Society, Vadodara",
  "Hotel Regency, Race Course, Rajkot",
  "Ahmedabad Airport, Terminal 1",
  "Surat Railway Station, main gate",
  "Satellite Road, near Shivranjani, Ahmedabad",
  "Vesu Canal Road, Surat",
];
const PLANS = [
  "Ahmedabad to Udaipur for a family function",
  "Surat to Saputara hill station",
  "Ahmedabad to Somnath and Diu",
  "Vadodara to Statue of Unity, Kevadia",
  "Airport pickup and city meetings",
  "Ahmedabad to Mount Abu",
  "Surat to Mumbai and back",
  "Rajkot to Dwarka darshan",
];
const HISTORY = [
  [1, "GJ05HV2403", -152],
  [2, "GJ01MS2404", -133],
  [3, "GJ18KC2405", -110],
  [4, "GJ01BM2407", -90],
  [5, "GJ01AU2408", -68],
  [6, "GJ01TF2410", -52],
  [7, "GJ01MN2411", -47],
  [8, "GJ01TR1201", -33],
  [9, "GJ01TR1702", -28],
  [10, "GJ01MB2603", -15],
  [11, "GJ01ME2409", -13],
  [12, "GJ05HV2403", -6],
]
  .map(([who, plate, start], i) => [
    "completed",
    who,
    plate,
    start,
    2 + (i % 3),
    {
      driver: i % 6,
      rating: [
        [5, "Drove carefully and kept the car very clean."],
        [4, "Friendly and on time."],
        [5, "Helped with our luggage and knew the route well."],
      ][i % 3],
    },
  ])
  .concat(
    [
      ["GJ01MS2404", 11],
      ["GJ18KC2405", 14],
      ["GJ01BM2407", 19],
      ["GJ01TF2410", 22],
      ["GJ01MB2603", 31],
      ["GJ01MN2411", 35],
    ].map(([plate, start], i) => ["confirmed", 13 + i, plate, start, 2, { driver: i }])
  );

const DRIVER_DONE = ["completed", "returning", "checking", "running"];

async function buildBookings(people, cars, drivers, rows, keyOf) {
  const old = await Booking.find({
    status: { $ne: "cancelled" },
    _id: { $nin: rows.map((r, n) => idFor(keyOf(r, n))) },
    endDate: { $gte: day(-200) },
  })
    .select("carId driverId deliverId startDate endDate")
    .lean();
  const busy = old.flatMap((b) =>
    [
      { car: String(b.carId), from: +b.startDate, to: +b.endDate },
      b.driverId && { who: String(b.driverId), from: +b.startDate, to: +b.endDate },
      b.deliverId && { who: String(b.deliverId), from: +b.startDate, to: +b.startDate },
    ].filter(Boolean)
  );
  const overlaps = (x, from, to) => x.from <= +to && x.to >= +from;
  let turn = 0;
  const freeDriver = (from, to) => {
    for (let i = 0; i < drivers.length; i++) {
      const d = drivers[(turn + i) % drivers.length];
      if (!busy.some((x) => x.who === String(d._id) && overlaps(x, from, to))) {
        turn += i + 1;
        return d;
      }
    }
    return null;
  };

  const bookings = [];
  for (const [n, [drivingOption, state, who, plate, start, days, more]] of rows.entries()) {
    const key = keyOf(rows[n], n);
    const car = cars[plate];
    const pricingType = more.perKm ? "perKm" : "daily";
    const plan = car?.plans.find(
      (p) => p.isActive && p.pricingType === pricingType && p.drivingOption === drivingOption
    );
    if (!plan) {
      console.log(`Left out: ${plate} has no ${pricingType} ${drivingOption} price`);
      continue;
    }
    const from = day(start);
    const to = day(start + days - 1 + (more.late || 0));
    if (
      state !== "cancelled" &&
      busy.some((x) => x.car === String(car._id) && overlaps(x, from, to))
    ) {
      console.log(`Left out, dates taken: ${car.displayName} ${iso(from)}`);
      continue;
    }

    const user = people[who - 1];
    const perKm = pricingType === "perKm";
    const done = state === "completed";
    const price = {
      ratePaise: plan.ratePaise,
      minimumBlockPaise: perKm ? plan.minimumBlockPaise || plan.ratePaise : 0,
      allowancePaise: plan.allowancePaise || 0,
      days,
    };
    const estimatedKm = perKm ? Math.round(more.perKm / 10) * 10 : 0;
    let estimatedPaise = days * (plan.ratePaise + price.allowancePaise);
    if (perKm) {
      estimatedPaise = perKmPrice(price, estimatedKm).total;
    }
    let status = "confirmed";
    if (done) {
      status = "completed";
    } else if (state === "cancelled") {
      status = "cancelled";
    }
    const createdAt = at(Math.min(start, 0) - 2 - (n % 6), 11 + (n % 7));
    const b = {
      _id: idFor(key),
      userId: user._id,
      carId: car._id,
      startDate: from,
      endDate: day(start + days - 1),
      drivingOption,
      pricingType,
      ...price,
      estimatedPaise,
      estimatedKm,
      status,
      pickupTime: ["09:00", "10:00", "07:30", "16:00"][n % 4],
      pickupAddress: ADDRESSES[n % ADDRESSES.length],
      tripNote: PLANS[n % PLANS.length],
      note: n % 5 === 0 ? "Please call before arriving." : "",
      payments: [],
      proofs: [],
      fuel: [],
      createdAt,
      updatedAt: createdAt,
      _state: state,
      _who: user,
      _meters: [],
      _bills: [],
    };

    let person = null;
    if (drivingOption === "driver" && !["waiting", "cancelled"].includes(state)) {
      const asked = more.drivers?.[more.driver];
      if (!asked) {
        person = freeDriver(from, to);
      } else if (!busy.some((x) => x.who === String(asked._id) && overlaps(x, from, to))) {
        person = asked;
      }
      if (!person) {
        console.log(`Left out, no free driver: ${car.displayName} ${iso(from)}`);
        continue;
      }
      Object.assign(b, {
        driverId: person._id,
        driverChosenAt: new Date(createdAt.getTime() + 3 * HOUR),
      });
    }
    if (drivingOption === "self" && state !== "cancelled") {
      const refused = state === "papersAgain";
      const checked = !["papers", "papersAgain"].includes(state);
      const paper = {
        image: { url: "pending", publicId: "" },
        state: checked ? "ok" : "pending",
        note: "",
        at: createdAt,
      };
      const licence = { ...paper };
      if (refused) {
        licence.state = "refused";
        licence.note = "The photo is blurred. Please send it again in good light.";
      }
      b.papers = { licence, idProof: { ...paper } };
      if (checked) {
        b.papersOkAt = new Date(createdAt.getTime() + 5 * HOUR);
      }
      if (checked && state !== "bring") {
        person = freeDriver(from, from);
        if (!person) {
          console.log(`Left out, no free driver: ${car.displayName} ${iso(from)}`);
          continue;
        }
        b.deliverId = person._id;
      }
    }
    if (state !== "cancelled") {
      busy.push({ car: String(car._id), from: +from, to: +to });
    }
    if (person) {
      busy.push({
        who: String(person._id),
        from: +from,
        to: +(drivingOption === "self" ? from : to),
      });
    }

    const km0 = 12000 + ((n * 1873) % 30000);
    const drove = more.perKm || days * (110 + ((n * 37) % 90));
    const started = done || ["returning", "checking", "running"].includes(state);
    const ended = done || ["returning", "checking"].includes(state);
    const back = start + days - 1 + (more.late || 0);
    const meter = (by, when, km, time) => b._meters.push({ by, when, km, at: time });
    if (state === "start") {
      meter("driver", "start", km0, at(0, 8));
      meter("customer", "start", km0, at(0, 8));
    }
    if (started) {
      Object.assign(b, { startOdometer: km0, tripStartedAt: at(start, 9.5) });
      if (drivingOption === "driver") {
        Object.assign(b, { startOkAt: at(start, 9.25), startedByDriver: true });
        meter("driver", "start", km0, at(start, 9));
        meter("customer", "start", km0, at(start, 9.1));
      } else {
        meter("office", "start", km0, at(start, 9.5));
      }
    }
    if (ended) {
      const endKm = km0 + drove;
      const when = at(Math.min(back, 0), 18);
      if (drivingOption === "driver") {
        meter("driver", "end", endKm, when);
        meter("customer", "end", endKm, when);
        Object.assign(b, { finishAskedAt: when, endOdometer: endKm, actualKm: drove });
      } else {
        meter("office", "end", endKm, when);
        Object.assign(b, { endOdometer: endKm, actualKm: drove });
      }
      if (perKm) {
        b.finalPaise = perKmPrice(price, drove).total;
      }
      if (state !== "checking") {
        Object.assign(b, {
          agreedAt: when,
          tripEndedAt: when,
          carCheck: { ok: !more.damage, note: more.damage || "", at: when },
        });
        if (drivingOption === "driver") {
          Object.assign(b, { finishByCustomer: "yes", finishByAdmin: "yes" });
        }
      }
    }
    if (done) {
      const late = more.late || 0;
      const penalty = perKm ? 50000 : Math.round(plan.ratePaise / 2);
      Object.assign(b, {
        carAnswer: { agree: true, note: "", at: at(back, 18.5) },
        returnedOn: day(back),
        keyAt: at(back, 19),
        finishedByDriver: drivingOption === "driver",
        extraDays: late,
        penaltyPerDayPaise: penalty,
        extraRentPaise: perKm ? 0 : late * plan.ratePaise,
        penaltyPaise: late * penalty,
        updatedAt: at(back, 19),
      });
      if (more.rating) {
        b.driverRating = { stars: more.rating[0], comment: more.rating[1], at: at(back + 1, 10) };
      }
    }

    if (more.fuel !== undefined) {
      const answered = more.fuel === 1;
      const amountPaise = (1800 + ((n * 230) % 1700)) * 100;
      const when = at(Math.min(start + 1, 0), 14);
      const pair = drivingOption === "driver" ? idFor(`${key} pair`) : undefined;
      let fuelType = "petrol";
      if (car.fuel === "cng" || car.fuel === "diesel") {
        fuelType = car.fuel;
      }
      const bill = (by, extra) => {
        const row = { _id: idFor(`${key} fuel ${by}`), by, fuel: fuelType, amountPaise };
        if (pair) {
          row.pair = pair;
        }
        row.km = km0 + 60;
        row.at = when;
        row.status = answered ? "approved" : "pending";
        row.answeredAt = answered ? at(Math.min(back, 0), 19) : null;
        return { ...row, ...extra };
      };
      b._bills.push(bill("customer", { settle: answered ? "rent" : null, want: "rent" }));
      if (drivingOption === "driver") {
        b._bills.push(bill("driver", { driverId: b.driverId }));
      }
    }

    const due =
      (b.finalPaise ?? b.estimatedPaise) + (b.extraRentPaise || 0) + (b.penaltyPaise || 0);
    let onBill = 0;
    for (const fuelBill of b._bills) {
      if (fuelBill.settle === "rent") {
        onBill += fuelBill.amountPaise;
      }
    }
    const part = (share) => Math.round((due * share) / 10000) * 10000;
    const pay = (amountPaise, note, paidAt) => {
      const i = b.payments.length;
      const online = (n + i) % 3 !== 0;
      b.payments.push({
        _id: idFor(`${key} pay ${i}`),
        amountPaise,
        method: online ? "online" : "cash",
        reference: online ? `UPI${parseInt(hex(key + i).slice(0, 10), 16)}`.slice(0, 15) : "",
        note,
        paidAt,
      });
    };
    if (done) {
      pay(part(0.3), "Advance", createdAt);
      pay(due - part(0.3) - onBill, "Balance", at(back, 18.75));
    } else if (more.advance) {
      pay(part(0.25), "Advance", createdAt);
    } else if (["running", "returning", "checking", "start", "confirmed"].includes(state)) {
      pay(part(n % 2 ? 0.5 : 0.3), "Advance", createdAt);
    }

    bookings.push(b);
  }
  return bookings;
}

async function bookingPhotos(b) {
  if (b.papers) {
    for (const kind of ["licence", "idProof"]) {
      const data = personPaper(kind, b._who, {
        licenceNumber: `GJ05${b._who.phone.slice(-4)}00${b._who.phone.slice(-5)}`,
        expiresAt: "2035-03-31",
        city: b._who.city,
      });
      b.papers[kind].image = await upload(
        makeDocumentSvg(kind, data, { blurry: b.papers[kind].state === "refused" }),
        `sample-${kind}`
      );
    }
  }
  const time = (d) =>
    new Date(d).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    });
  b.proofs = [];
  for (const m of b._meters) {
    b.proofs.push({ ...m, image: await meterPhoto(m.km, time(m.at)) });
  }
  b.fuel = [];
  for (const f of b._bills) {
    b.fuel.push({ ...f, image: await meterPhoto(f.km, time(f.at)) });
  }
  const first = b.proofs.find((p) => p.when === "start");
  const last = b.proofs.find((p) => p.when === "end");
  if (b.startOdometer && first) {
    b.startMeterImage = first.image;
  }
  if (b.endOdometer && last) {
    b.endMeterImage = last.image;
  }
}

async function addAll() {
  const [locations, carList, admin] = await Promise.all([
    Location.find().lean(),
    Car.find().lean(),
    User.findOne({ role: "admin" }).lean(),
  ]);
  if (!admin) {
    throw new Error("No admin account found. Run npm run create-admin first.");
  }
  const cars = Object.fromEntries(carList.map((c) => [c.registration, c]));
  const place = (name) =>
    (locations.find((l) => l.name.toLowerCase().includes(name)) || locations[0])._id;

  if (givenPassword !== undefined && givenPassword.length < 8) {
    throw new Error("The password needs at least 8 characters.");
  }
  const password = await bcrypt.hash(givenPassword || crypto.randomBytes(24).toString("hex"), 12);
  const person = (key, name, email, phone, role, joined, more = {}) => ({
    _id: idFor(`user ${key}`),
    name,
    email,
    phone,
    password,
    role,
    isEmailVerified: true,
    lastLoginAt: at(-(joined % 9), 10 + (joined % 8)),
    createdAt: at(-joined, 12),
    updatedAt: at(-joined, 12),
    ...more,
  });
  const customers = SAMPLE_CUSTOMERS.map((c, i) => ({
    ...person(
      `customer ${i}`,
      c.name,
      c.email,
      `+9190000100${String(i + 1).padStart(2, "0")}`,
      "user",
      260 - i * 12
    ),
    city: c.city,
  }));
  const STATES = [
    ["verified", "unavailable"],
    ["verified", "retired"],
    ["pending", "unavailable"],
    ["rejected", "unavailable"],
    ...Array(6).fill(["verified", "active"]),
  ];
  const newDrivers = SAMPLE_DRIVERS.map((d, i) => {
    const [verification, status] = STATES[i];
    const user = person(
      `driver ${i}`,
      d.name,
      d.email,
      `+9190000200${String(i + 1).padStart(2, "0")}`,
      verification === "verified" ? "driver" : "user",
      [120, 95, 70, 45, 300, 270, 240, 210, 200, 190][i]
    );
    const driver = {
      _id: idFor(`driver ${i}`),
      userId: user._id,
      name: d.name,
      phone: user.phone,
      licenceNumber: `GJ${String(i + 1).padStart(2, "0")}2019004${String(1200 + i * 37)}`,
      licenceExpiry: day(700 + i * 90),
      locationId: place(
        [
          "surat",
          "ahmedabad",
          "varachha",
          "ahmedabad",
          "surat",
          "ahmedabad",
          "varachha",
          "pune",
          "mumbai",
          "bengaluru",
        ][i]
      ),
      experienceYears: [7, 14, 3, 2, 9, 6, 11, 5, 8, 4][i],
      verification,
      status,
      rejectReason:
        verification === "rejected"
          ? "The licence photo does not match the licence number. Please upload it again."
          : "",
      createdAt: user.createdAt,
      updatedAt: user.createdAt,
    };
    return { user, driver };
  });

  const clash = await User.find({
    _id: { $nin: [...customers, ...newDrivers.map((d) => d.user)].map((u) => u._id) },
    $or: [
      { email: { $in: [...customers, ...newDrivers.map((d) => d.user)].map((u) => u.email) } },
      { phone: { $in: [...customers, ...newDrivers.map((d) => d.user)].map((u) => u.phone) } },
    ],
  })
    .select("email")
    .lean();
  if (clash.length) {
    throw new Error(`Already used by another account: ${clash.map((u) => u.email).join(", ")}`);
  }
  await add(
    User,
    [...customers, ...newDrivers.map((d) => d.user)].map(({ city, ...u }) => u)
  );
  if (givenPassword && !dryRun) {
    await User.updateMany(mine, { $set: { password } });
  }
  await add(
    Driver,
    newDrivers.map((d) => d.driver)
  );

  const paper = (key, owner, user, kind, reviewStatus, rejectReason = "") => {
    const expiresAt = kind === "licence" ? owner.licenceExpiry || day(900) : undefined;
    return {
      _id: idFor(`paper ${key} ${kind}`),
      ownerType: owner.licenceNumber ? "driver" : "user",
      ownerId: owner._id,
      kind,
      reviewStatus,
      rejectReason,
      expiresAt,
      uploadedBy: user._id,
      createdAt: reviewStatus === "pending" ? at(-2, 11) : at(-30, 11),
      file: { url: "pending", publicId: "" },
      _draw: [
        kind,
        personPaper(kind, user, {
          licenceNumber:
            owner.licenceNumber || `GJ05${user.phone.slice(-4)}00${user.phone.slice(-5)}`,
          expiresAt,
          city: user.city || "Ahmedabad",
        }),
      ],
    };
  };
  const papers = [];
  for (const [i, { user, driver }] of newDrivers.entries()) {
    for (const kind of ["licence", "idProof"]) {
      let reviewStatus = "verified";
      let reason = "";
      if (driver.verification === "rejected" && kind === "licence") {
        reviewStatus = "rejected";
        reason = driver.rejectReason;
      } else if (driver.verification === "pending") {
        reviewStatus = "pending";
      }
      papers.push(paper(`driver ${i}`, driver, user, kind, reviewStatus, reason));
    }
  }
  for (const [i, customer] of customers.slice(0, 8).entries()) {
    let reviewStatus = "verified";
    let reason = "";
    if (i === 6) {
      reviewStatus = "pending";
    }
    if (i === 7) {
      reviewStatus = "rejected";
      reason = "The corners of the card are cut off. Please upload the full card.";
    }
    const kind = i % 2 ? "idProof" : "licence";
    papers.push(paper(`customer ${i}`, customer, customer, kind, reviewStatus, reason));
  }
  const savedPapers = await add(Document, papers, async (p) => {
    p.file = await upload(makeDocumentSvg(p._draw[0], p._draw[1]), `sample-${p.kind}`);
  });
  for (const p of savedPapers) {
    if (p.ownerType === "driver") {
      await Driver.updateOne({ _id: p.ownerId }, { $addToSet: { documentIds: p._id } });
    }
  }

  const drivers = await Driver.find({ verification: "verified", status: "active" })
    .sort({ name: 1 })
    .lean();
  if (!drivers.length) {
    throw new Error("No active verified driver found. Add one first.");
  }
  const firstRun = !(await Booking.exists(mine));
  const main = [
    ...DRIVER_RIDES.map((r) => ["driver", ...r]),
    ...SELF_RIDES.map((r) => ["self", ...r]),
  ];
  const bookings = firstRun
    ? await buildBookings(customers, cars, drivers, main, (r, n) => `ride ${r[0]} ${n}`)
    : [];
  if (!firstRun) {
    console.log("Car bookings   already there");
  } else {
    const savedRides = await add(Booking, bookings, bookingPhotos);
    console.log(
      `               states: ${[...new Set(bookings.map((b) => `${b.drivingOption}:${b._state}`))].length} kinds of driver and self drive states`
    );
    await addAgreements(savedRides);
    await addWork(savedRides, drivers);
  }
  await addHistory(
    customers,
    cars,
    newDrivers.slice(4).map((d) => d.driver)
  );

  await addTrips(customers);
  await addEvents(customers);
  await addMessages(customers, admin);
  await addReviews(customers);
}

async function addHistory(customers, cars, team) {
  const keyOf = (r, n) => `history ${n}`;
  const stored = await Driver.find({ _id: { $in: team.map((d) => d._id) } }).lean();
  team = team.map((d) => stored.find((x) => String(x._id) === String(d._id)) || d);
  const rows = HISTORY.map(([state, who, plate, start, days, more]) => [
    "driver",
    state,
    who,
    plate,
    start,
    days,
    { ...more, drivers: team },
  ]);
  if (await Booking.exists({ _id: { $in: rows.map((r, n) => idFor(keyOf(r, n))) } })) {
    return console.log("Driver rides   already there");
  }
  const saved = await add(
    Booking,
    await buildBookings(customers, cars, team, rows, keyOf),
    bookingPhotos
  );
  await addAgreements(saved);
  await addWork(saved, team);
}

async function addReviews(customers) {
  const TEXTS = [
    [5, "Clean car, quick pickup and the price matched what the website showed."],
    [5, "Our driver was polite and careful on the highway."],
    [4, "Booking was easy. Pickup took a few minutes longer than planned."],
    [5, "Comfortable car for a family trip to Udaipur."],
    [3, "The car was fine, but the return check took long."],
    [5, "Signing the agreement online saved time at handover."],
    [4, "Good value for a three day self drive."],
    [5, "The convoy arrived on time and looked wonderful."],
    [4, "Well planned group trip with good stays."],
    [5, "Very helpful office team when our dates changed."],
    [5, "Spotless car and a clear bill at the end."],
    [4, "Nice drive to Saputara. Would like more pickup points."],
    [2, "We waited half an hour for the car at the airport."],
    [5, "Safe driving through the hills, we will book again."],
  ];
  await add(
    Review,
    TEXTS.map(([rating, comment], i) => ({
      _id: idFor(`review ${i}`),
      userId: customers[i]._id,
      rating,
      comment: `${comment} (Sample review)`,
      status: "hidden",
      createdAt: at(-4 - i * 9, 15),
    }))
  );
}

async function addAgreements(bookings) {
  if (!bookings.length) {
    return;
  }
  const terms = { self: await getTerms("self"), driver: await getTerms("driver") };
  const full = await Booking.find({ _id: { $in: bookings.map((b) => b._id) } })
    .populate([
      { path: "userId", select: "name email phone" },
      {
        path: "carId",
        select: "displayName registration locationId",
        populate: { path: "locationId", select: "name" },
      },
      { path: "driverId", select: "name" },
      { path: "deliverId", select: "name" },
    ])
    .lean();
  const state = Object.fromEntries(bookings.map((b) => [String(b._id), b._state]));
  const company = (await Signer.findOne({ key: "company" }).lean()) || {
    name: "GoCruze Front Desk",
    signature: signature("GoCruze Front Desk"),
  };
  const rows = full.map((b, i) => {
    const s = state[String(b._id)];
    const t = terms[b.drivingOption];
    const signed = DRIVER_DONE.includes(s);
    const issued = signed || s === "confirmed";
    const officeAt = new Date(b.createdAt.getTime() + 6 * HOUR);
    const paper = signed && i % 4 === 0;

    let office = {};
    if (issued) {
      office = { name: company.name, signature: company.signature, signedAt: officeAt };
    }
    let customer = {};
    if (signed) {
      customer = {
        name: b.userId.name,
        signature: paper ? "" : signature(b.userId.name),
        signedAt: new Date(officeAt.getTime() + 2 * HOUR),
        method: paper ? "paper" : "screen",
      };
    }
    return {
      _id: idFor(`agreement ${b._id}`),
      number: numberFor(b._id, b.createdAt),
      bookingId: b._id,
      userId: b.userId._id,
      kind: b.drivingOption,
      termsVersion: t.version,
      sections: t.sections,
      acceptedAt: b.createdAt,
      office,
      customer,
      details: issued ? detailsOf(b) : null,
      createdAt: b.createdAt,
    };
  });
  await add(Agreement, rows);
}

async function addWork(bookings, drivers) {
  const open = new Set(
    (await Shift.find({ open: true }).select("driverId").lean()).map((s) => String(s.driverId))
  );
  const shifts = [];
  for (const b of bookings.filter(
    (x) => x.drivingOption === "driver" && x.driverId && x.tripStartedAt
  )) {
    const driver = drivers.find((d) => String(d._id) === String(b.driverId));
    const days = Math.min(
      Math.round((b.endDate - b.startDate) / DAY) + 1 + (b.extraDays || 0),
      Math.round((today - b.startDate) / DAY) + 1
    );
    const perDay = Math.round(
      ((b.endOdometer || b.startOdometer + days * 140) - b.startOdometer) / days
    );
    for (let i = 0; i < days; i++) {
      const offset = Math.round((b.startDate - today) / DAY) + i;
      const running = b._state === "running" && offset === 0;
      if (running && open.has(String(driver._id))) {
        continue;
      }
      const startAt = at(offset, 9);
      const endAt = running ? null : at(offset, 18);
      const rest = at(offset, 13);
      const restEnd = at(offset, 13.75);
      let breaks = [];
      if (rest > startAt && (!endAt || restEnd < endAt) && restEnd > rest) {
        breaks = [{ startAt: rest, endAt: restEnd }];
      }
      let endKm = b.startOdometer + (i + 1) * perDay;
      if (running) {
        endKm = null;
      } else if (i === days - 1 && b.endOdometer) {
        endKm = b.endOdometer;
      }
      shifts.push({
        _id: idFor(`shift ${b._id} ${i}`),
        driverId: driver._id,
        bookingId: b._id,
        date: day(offset),
        startAt,
        endAt,
        open: running,
        breaks,
        startKm: b.startOdometer + i * perDay,
        endKm,
        payType: driver.payType,
        ratePaise: driver.payType === "perDay" ? driver.payPerDayPaise : driver.payPerKmPaise,
        createdAt: startAt,
      });
    }
  }
  await add(Shift, shifts);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const salaries = [];
  for (const [i, d] of drivers.entries()) {
    const worked = shifts.filter(
      (s) => String(s.driverId) === String(d._id) && s.date < monthStart
    );
    const amountPaise = payOf(worked);
    if (amountPaise <= 0) {
      continue;
    }
    const paidAt = at(Math.round((monthStart - today) / DAY) + 4, 12);
    salaries.push({
      _id: idFor(`salary ${d._id}`),
      driverId: d._id,
      amountPaise,
      method: i % 2 ? "cash" : "online",
      note: "Salary for the trips before this month",
      paidAt,
      createdAt: paidAt,
    });
  }
  await add(Salary, salaries);
}

async function addTrips(customers) {
  const trips = [];
  const missing = [];
  for (const { was = [], ...trip } of tripList) {
    const old = await Trip.findOne({ title: { $in: [trip.title, ...was] } }).lean();
    if (old) {
      trips.push(old);
    } else {
      missing.push({ ...trip, _id: idFor(`trip ${trip.title}`), createdAt: at(-90, 10) });
    }
  }
  await add(Trip, missing);
  trips.push(...missing);
  const SEATS = [
    [0, 2, 2, 40, "confirmed", "Vegetarian meals for both of us, please."],
    [0, 6, 4, 33, "confirmed", ""],
    [0, 10, 3, 6, "pending", "Can we get rooms next to each other?"],
    [0, 14, 2, 21, "cancelled", "Our leave was not approved."],
    [1, 1, 2, 29, "confirmed", ""],
    [1, 7, 5, 18, "confirmed", "Group of college friends."],
    [1, 13, 2, 3, "pending", ""],
    [2, 3, 6, 25, "confirmed", "One senior citizen in the group."],
    [2, 9, 4, 12, "confirmed", ""],
    [2, 16, 3, 2, "pending", "Is pickup from Surat possible?"],
    [2, 18, 2, 15, "cancelled", ""],
    [3, 4, 2, 20, "confirmed", "Anniversary trip."],
    [3, 11, 4, 9, "confirmed", ""],
    [3, 20, 2, 1, "pending", ""],
  ];
  const seats = SEATS.map(([t, who, members, ago, status, note], i) => {
    const trip = trips[t];
    const c = customers[who - 1];
    return {
      _id: idFor(`seat ${i}`),
      trip: trip._id,
      user: c._id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      members,
      total: members * trip.pricePerMember,
      note,
      status,
      createdAt: at(-ago, 15),
    };
  });
  for (const s of await add(TripBooking, seats)) {
    if (s.status !== "cancelled") {
      await Trip.updateOne({ _id: s.trip }, { $inc: { bookedMembers: s.members } });
    }
  }
}

const HELI = {
  entry: ["Wedding Entry", 150000, 3],
  vidaai: ["Entry + Vidaai", 275000, 3],
  scenic: ["Scenic Round Trip", 320000, 4],
};
const CONVOY = {
  shahi: ["Shahi Sawari", 30000, "1 x Toyota Fortuner, 2 x Mahindra Scorpio-N"],
  baraat: ["Royal Baraat", 68000, "2 x Toyota Fortuner, 4 x Mahindra Scorpio-N, 2 x Mahindra Thar"],
  maharaja: [
    "Maharaja Entry",
    117000,
    "1 x Range Rover Velar, 2 x Mercedes-Benz E-Class, 1 x BMW 530i, 2 x Toyota Fortuner",
  ],
  grand: [
    "Grand Royal",
    159000,
    "2 x Mercedes-Benz E-Class, 4 x Toyota Fortuner, 6 x Mahindra Scorpio-N, 4 x Mahindra Thar",
  ],
};
const EVENTS = [
  [
    "helicopter",
    "vidaai",
    2,
    -71,
    "Udaipur",
    "Jagmandir lawns, Lake Pichola",
    "completed",
    "Groom lands at 6 pm, send-off the next morning.",
  ],
  [
    "helicopter",
    "entry",
    5,
    -26,
    "Ahmedabad",
    "Karnavati Club party plot, SG Highway",
    "completed",
    "",
  ],
  [
    "helicopter",
    "scenic",
    8,
    34,
    "Surat",
    "Dumas Road farmhouse",
    "confirmed",
    "Photo flight over the coast for the couple.",
  ],
  ["helicopter", "entry", 12, 52, "Vadodara", "Laxmi Vilas banquet lawns", "confirmed", ""],
  [
    "helicopter",
    "vidaai",
    15,
    63,
    "Rajkot",
    "Imperial Palace grounds",
    "pending",
    "Please tell us what permissions are needed.",
  ],
  ["helicopter", "scenic", 18, 80, "Jamnagar", "Seaside resort, Balachadi Road", "pending", ""],
  [
    "helicopter",
    "entry",
    19,
    18,
    "Gandhinagar",
    "Sector 21 party plot",
    "cancelled",
    "The venue did not allow a landing.",
  ],
  [
    "convoy",
    "baraat",
    1,
    -83,
    "Surat",
    "Vesu Canal Road, Surat",
    "completed",
    "Baraat starts at 7 pm.",
  ],
  ["convoy", "maharaja", 7, -34, "Ahmedabad", "Thaltej Cross Roads, Ahmedabad", "completed", ""],
  [
    "convoy",
    "grand",
    11,
    27,
    "Udaipur",
    "Fateh Sagar Road, Udaipur",
    "confirmed",
    "Sixteen cars, please arrive one hour early.",
  ],
  ["convoy", "shahi", 16, 41, "Anand", "Vallabh Vidyanagar, Anand", "confirmed", ""],
  [
    "convoy",
    "baraat",
    20,
    57,
    "Bhavnagar",
    "Waghawadi Road, Bhavnagar",
    "pending",
    "Can the Thars lead the entry?",
  ],
  ["convoy", "maharaja", 4, 72, "Vadodara", "Alkapuri Circle, Vadodara", "pending", ""],
  [
    "convoy",
    "shahi",
    17,
    15,
    "Mehsana",
    "Radhanpur Road, Mehsana",
    "cancelled",
    "Wedding date was moved.",
  ],
];
async function addEvents(customers) {
  const rows = EVENTS.map(([kind, pack, who, offset, city, venue, status, note], i) => {
    const [name, shownPrice, extra] = (kind === "helicopter" ? HELI : CONVOY)[pack];
    const c = customers[who - 1];
    const agreed = status === "pending" ? null : shownPrice;
    const createdAt = at(Math.min(offset, 0) - 20 - i, 13);
    let paid = 0;
    if (status === "completed") {
      paid = shownPrice;
    } else if (status === "confirmed") {
      paid = shownPrice / 2;
    }
    return {
      _id: idFor(`event ${i}`),
      kind,
      package: name,
      details: kind === "convoy" ? extra : "",
      count: kind === "helicopter" ? extra : 1,
      date: day(offset),
      city,
      place: venue,
      user: c._id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      note,
      shownPrice,
      finalPrice: status === "cancelled" ? null : agreed,
      paid,
      adminNote:
        status === "confirmed"
          ? "50% advance received. Permissions and route being confirmed."
          : "",
      status,
      createdAt,
    };
  });
  await add(Wedding, rows);
}

async function addMessages(customers, admin) {
  const MESSAGES = [
    [
      3,
      "Booking help",
      2,
      "new",
      "I booked a self drive car. Can my husband also drive it if I send their licence?",
    ],
    [
      9,
      "Payment",
      7,
      "new",
      "I paid the advance by UPI this morning. Can you confirm that you received it?",
    ],
    [14, "Group trips", 20, "new", "Is there a single room option on the Kerala trip?"],
    [
      5,
      "Damage or accident",
      30,
      "read",
      "Can you send me the repair estimate for the bumper scratch?",
    ],
    [12, "Booking help", 49, "read", "Our driver is very good. Can we extend the trip by one day?"],
    [
      1,
      "Wedding services",
      76,
      "replied",
      "Do you decorate the cars with fresh flowers?",
      "Yes, fresh flower decoration is part of every convoy package. Share your colour choice a week before.",
    ],
    [
      7,
      "Payment",
      120,
      "replied",
      "Please send the bill for my last trip.",
      "Your bill is in your account under My bookings. Open the booking and choose Bill.",
    ],
    [
      18,
      "Something else",
      200,
      "replied",
      "Which documents are needed for self drive?",
      "A valid driving licence and one photo ID. Upload both while booking and we check them the same day.",
    ],
  ];
  const rows = MESSAGES.map(([who, topic, hours, status, message, answer], i) => {
    const c = customers[who - 1];
    const createdAt = new Date(now.getTime() - hours * HOUR);
    const sentAt = new Date(Math.min(createdAt.getTime() + HOUR, now.getTime()));
    return {
      _id: idFor(`message ${i}`),
      user: c._id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      topic,
      message,
      status,
      createdAt,
      updatedAt: answer ? sentAt : createdAt,
      lastAt: answer ? sentAt : createdAt,
      replies: answer
        ? [
            {
              _id: idFor(`answer ${i}`),
              subject: `Re: your message to us (${topic})`,
              body: answer,
              sentBy: admin._id,
              sentAt,
            },
          ]
        : [],
    };
  });
  await add(Message, rows);
}

async function removeAll() {
  const [papers, bookings, seats] = await Promise.all([
    Document.find(mine).lean(),
    Booking.find(mine).lean(),
    TripBooking.find(mine).lean(),
  ]);
  const bookingIds = bookings.map((b) => b._id);
  console.log(
    `${dryRun ? "Would remove" : "Removing"}: ${papers.length} papers, ${bookings.length} car bookings, ${seats.length} trip bookings, ${await Wedding.countDocuments(mine)} helicopter and convoy bookings, ${await Message.countDocuments(mine)} messages, ${await Review.countDocuments(mine)} reviews, ${await Driver.countDocuments(mine)} drivers, ${await User.countDocuments(mine)} people`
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
  const files = [
    ...papers.map((p) => p.file),
    ...bookings.flatMap((b) => [
      b.papers?.licence?.image,
      b.papers?.idProof?.image,
      ...(b.proofs || []).map((p) => p.image),
      ...(b.fuel || []).map((f) => f.image),
    ]),
  ].filter((f) => f?.publicId);
  for (let i = 0; i < files.length; i += 6) {
    await Promise.all(files.slice(i, i + 6).map((f) => deleteImage(f.publicId)));
  }
  await Agreement.deleteMany({ bookingId: { $in: bookingIds } });
  for (const Model of [Shift, Salary, Document, Booking, TripBooking, Wedding, Message, Review]) {
    await Model.deleteMany(mine);
  }
  for (const trip of await Trip.find(mine).lean()) {
    if (!(await TripBooking.exists({ trip: trip._id }))) {
      await Trip.deleteOne({ _id: trip._id });
    }
  }
  for (const Model of [Driver, User]) {
    await Model.deleteMany(mine);
  }
}

try {
  await connectDatabase();
  if (arg("--remove")) {
    await removeAll();
  } else {
    await addAll();
  }
  console.log(dryRun ? "Dry run: nothing was saved." : "Done.");
} catch (error) {
  console.error(error.stack || error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
