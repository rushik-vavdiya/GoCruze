import crypto from "node:crypto";
import fs from "node:fs";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import { connectDatabase } from "../src/config/database.js";
import "../src/config/cloudinary.js";
import { User } from "../src/modules/user/user.model.js";
import { Driver } from "../src/modules/driver/driver.model.js";
import { approve } from "../src/modules/driver/driver.service.js";
import { Document } from "../src/modules/document/document.model.js";
import { Location } from "../src/modules/location/location.model.js";
import { Booking } from "../src/modules/booking/booking.model.js";
import { samplePaper } from "./seed-data/sample-paper.js";

const FILE = new URL("../.env.test-drivers", import.meta.url);
const ENDS = "2032-12-31";
const people = [
  ["Arjun Solanki", 8, "#c98f65", "#1f5f8b"],
  ["Kabir Rathod", 5, "#a86f48", "#2f7d4f"],
  ["Dev Trivedi", 11, "#d9a57c", "#8a3b2a"],
  ["Nikhil Barot", 3, "#b98058", "#4b4a8f"],
  ["Harsh Vaghela", 6, "#94603d", "#5b5f66"],
].map(([name, years, skin, shirt], i) => ({
  n: i + 1,
  name,
  years,
  skin,
  shirt,
  email: `driver${i + 1}@example.com`,
  phone: `+91000000000${i + 1}`,
  licence: `SAMPLE-DL-000${i + 1}`,
  idNumber: `SAMPLE-ID-000${i + 1}`,
}));
const emails = people.map((p) => p.email);
function nice(day) {
  return new Date(day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function paper(p, kind, place) {
  return samplePaper({
    ...p,
    title: kind === "licence" ? "Driving licence" : "ID proof",
    rows:
      kind === "licence"
        ? [
            ["Licence number", p.licence],
            ["May drive", "Cars"],
            ["Driving since", `${new Date().getFullYear() - p.years}`],
            ["Valid until", nice(ENDS)],
          ]
        : [
            ["ID number", p.idNumber],
            ["Works from", place],
            ["Phone", p.phone],
            ["Email", p.email],
          ],
  });
}

function upload(svg, name) {
  return new Promise((resolve, reject) =>
    cloudinary.uploader
      .upload_stream(
        {
          folder: "documents",
          format: "jpg",
          quality: 90,
          filename_override: name,
          use_filename: true,
          unique_filename: true,
        },
        (error, result) =>
          error
            ? reject(new Error(error.message))
            : resolve({ url: result.secure_url, publicId: result.public_id })
      )
      .end(Buffer.from(svg))
  );
}

function password() {
  const old =
    fs.existsSync(FILE) &&
    fs
      .readFileSync(FILE, "utf8")
      .match(/^TEST_DRIVER_PASSWORD=(.+)$/m)?.[1]
      .trim();
  if (old) {
    return old;
  }
  const made = `Gc7-${crypto.randomBytes(12).toString("base64url")}`;
  fs.writeFileSync(
    FILE,
    `# Sign in of the test drivers: ${emails[0]} to ${emails.at(-1)}, all with this password.\n# Only for this computer. Do not share it and do not put it in git.\nTEST_DRIVER_PASSWORD=${made}\n`
  );
  return made;
}

async function addAll(dryRun) {
  const places = await Location.find().sort({ name: 1 }).lean();
  if (!places.length) {
    throw new Error("Add a location first");
  }
  for (const p of people) {
    const place = places[(p.n - 1) % places.length];
    let user = await User.findOne({ email: p.email });
    if (user && user.phone !== p.phone) {
      throw new Error(`${p.email} belongs to somebody else`);
    }
    if (user && (await Driver.exists({ userId: user._id, verification: "verified" }))) {
      console.log(`${p.email} is already there`);
      continue;
    }
    if (dryRun) {
      console.log(`would add ${p.name}, ${p.email}, ${place.name}`);
      continue;
    }
    user ||= await User.create({
      name: p.name,
      email: p.email,
      phone: p.phone,
      password: password(),
      isEmailVerified: true,
    });
    const driver =
      (await Driver.findOne({ userId: user._id })) ||
      (await Driver.create({
        userId: user._id,
        name: p.name,
        phone: p.phone,
        licenceNumber: p.licence,
        licenceExpiry: new Date(ENDS),
        locationId: place._id,
        experienceYears: p.years,
        verification: "pending",
        status: "unavailable",
      }));
    for (const kind of ["licence", "idProof"]) {
      if (await Document.exists({ ownerType: "driver", ownerId: driver._id, kind })) {
        continue;
      }
      const file = await upload(paper(p, kind, place.name), `sample-${kind}-driver${p.n}`);
      const doc = await Document.create({
        ownerType: "driver",
        ownerId: driver._id,
        kind,
        expiresAt: kind === "licence" ? new Date(ENDS) : undefined,
        file,
        uploadedBy: user._id,
      });
      await Driver.updateOne({ _id: driver._id }, { $addToSet: { documentIds: doc._id } });
    }
    await approve(driver._id);
    console.log(`added ${p.name}, ${p.email}, ${place.name}`);
  }
}

async function removeAll() {
  const users = await User.find({
    email: { $in: emails },
    phone: { $in: people.map((p) => p.phone) },
  }).lean();
  const userIds = users.map((u) => u._id);
  const ids = (
    await Driver.find({ userId: { $in: userIds } })
      .select("_id")
      .lean()
  ).map((d) => d._id);
  const open = await Booking.countDocuments({ driverId: { $in: ids }, status: "confirmed" });
  if (open) {
    throw new Error(
      `${open} open bookings still have a test driver. Give them another driver or cancel them first. Nothing was removed.`
    );
  }
  const papers = await Document.find({ ownerType: "driver", ownerId: { $in: ids } }).lean();
  const db = mongoose.connection.db;
  for (const p of papers) {
    if (p.file.publicId) {
      await cloudinary.uploader.destroy(p.file.publicId, { invalidate: true });
    }
  }
  await Document.deleteMany({ _id: { $in: papers.map((p) => p._id) } });
  for (const name of ["shifts", "salaries"]) {
    await db.collection(name).deleteMany({ driverId: { $in: ids } });
  }
  for (const name of ["notifications", "sessions", "pushdevices"]) {
    await db
      .collection(name)
      .deleteMany({ $or: [{ user: { $in: userIds } }, { userId: { $in: userIds } }] });
  }
  await Driver.deleteMany({ _id: { $in: ids } });
  await User.deleteMany({ _id: { $in: userIds }, role: { $ne: "admin" } });
  fs.rmSync(FILE, { force: true });
  console.log(`removed ${users.length} test drivers and ${papers.length} papers`);
}

if (process.argv.includes("--draw")) {
  fs.writeFileSync(process.argv.at(-1), paper(people[0], "licence", "Office"));
} else {
  await connectDatabase();
  try {
    await (process.argv.includes("--remove")
      ? removeAll()
      : addAll(process.argv.includes("--dry-run")));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
  await mongoose.disconnect();
}
