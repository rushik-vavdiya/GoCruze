import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { ROLES } from "../src/config/roles.js";
import { User } from "../src/modules/user/user.model.js";
import { Location } from "../src/modules/location/location.model.js";
import { Category } from "../src/modules/category/category.model.js";
import { Car } from "../src/modules/car/car.model.js";
import { Driver } from "../src/modules/driver/driver.model.js";
import { Review } from "../src/modules/review/review.model.js";
import { v2 as cloudinary } from "cloudinary";
import { Document } from "../src/modules/document/document.model.js";
import { uploadImage, deleteImages } from "../src/modules/upload/upload.service.js";
import { locations } from "./seed-data/locations.js";
import { categories } from "./seed-data/categories.js";
import { customers, drivers } from "./seed-data/users.js";
import { cars } from "./seed-data/cars.js";
import { reviews } from "./seed-data/reviews.js";
import { personDocuments, carDocuments } from "./seed-data/documents.js";
import { makeDocumentSvg } from "./seed-data/document-image.js";

const SEED_PASSWORD = process.env.SEED_PASSWORD || "Password123";

async function seedLocations() {
  const saved = {};

  for (const item of locations) {
    let location = await Location.findOne({ name: item.name });
    if (!location) {
      location = await Location.create(item);
    }
    saved[item.name] = location;
  }

  console.log(`Locations: ${locations.length}`);
  return saved;
}

async function seedCategories() {
  const saved = {};

  for (const item of categories) {
    let category = await Category.findOne({ slug: item.slug });
    if (!category) {
      category = await Category.create(item);
    } else if (item.image && !category.image?.url) {
      category.image = item.image;
      await category.save();
    }
    saved[item.slug] = category;
  }

  console.log(`Categories: ${categories.length}`);
  return saved;
}

async function findOrCreateUser(item, role) {
  let user = await User.findOne({ email: item.email });

  if (!user) {
    user = await User.create({
      name: item.name,
      email: item.email,
      phone: item.phone,
      password: SEED_PASSWORD,
      role,
      isEmailVerified: true,
    });
    return { user, created: true };
  }

  return { user, created: false };
}

async function seedCustomers() {
  const saved = {};
  let created = 0;

  for (const item of customers) {
    const result = await findOrCreateUser(item, ROLES.USER);
    saved[item.email] = result.user;
    if (result.created) created++;
  }

  console.log(`Customers: ${customers.length} (${created} new)`);
  return saved;
}

async function seedDrivers(savedLocations) {
  let created = 0;

  for (const item of drivers) {
    const role = item.verification === "verified" ? ROLES.DRIVER : ROLES.USER;
    const result = await findOrCreateUser(item, role);

    const exists = await Driver.findOne({ userId: result.user._id });
    if (exists) continue;

    await Driver.create({
      userId: result.user._id,
      name: item.name,
      phone: item.phone,
      licenceNumber: item.licenceNumber,
      licenceExpiry: new Date(item.licenceExpiry),
      locationId: savedLocations[item.location]._id,
      experienceYears: item.experienceYears,
      verification: item.verification,
      status: item.verification === "verified" ? "active" : "unavailable",
    });
    created++;
  }

  console.log(`Drivers: ${drivers.length} (${created} new)`);
}

async function downloadImage(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": "car-rental-seed/1.0 (development seed script)" },
  });

  if (!response.ok) {
    throw new Error(`Download failed (${response.status})`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function getCarImages(car) {
  const images = [];
  const fileName = `${car.make} ${car.model}`;

  for (const url of car.images) {
    try {
      const buffer = await downloadImage(url);
      const image = await uploadImage({ buffer, originalname: fileName }, fileName, "cars");
      images.push(image);
    } catch (error) {
      console.log(`  Could not upload a photo of ${fileName}, using the online link instead (${error.message})`);
      images.push({ url, publicId: "" });
    }
  }

  return images;
}

async function seedCars(savedLocations, savedCategories) {
  let created = 0;

  for (const item of cars) {
    const exists = await Car.findOne({ registration: item.registration });
    if (exists) continue;

    console.log(`  Adding ${item.make} ${item.model}...`);
    const images = await getCarImages(item);

    await Car.create({
      registration: item.registration,
      make: item.make,
      model: item.model,
      displayName: `${item.make} ${item.model}`,
      year: item.year,
      categoryId: savedCategories[item.category]._id,
      locationId: savedLocations[item.location]._id,
      fuel: item.fuel,
      transmission: item.transmission,
      seats: item.seats,
      colour: item.colour,
      description: item.description,
      features: item.features,
      images,
      plans: item.plans,
      status: item.status || "available",
      insuranceExpiry: new Date("2027-03-31"),
      registrationExpiry: new Date(`${item.year + 15}-03-31`),
    });
    created++;
  }

  console.log(`Cars: ${cars.length} (${created} new)`);
}

async function seedReviews(savedCustomers) {
  let created = 0;

  for (const item of reviews) {
    const user = savedCustomers[item.email];
    if (!user) continue;

    const exists = await Review.findOne({ userId: user._id });
    if (exists) continue;

    await Review.create({ userId: user._id, rating: item.rating, comment: item.comment });
    created++;
  }

  console.log(`Reviews: ${reviews.length} (${created} new)`);
}

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function uploadDocumentImage(svg, fileName) {
  return new Promise((resolve, reject) => {
    const options = {
      folder: "documents",
      format: "png",
      filename_override: fileName,
      use_filename: true,
      unique_filename: true,
    };
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve({ url: result.secure_url, publicId: result.public_id });
    });
    stream.end(Buffer.from(svg));
  });
}

async function saveSampleDocument({ ownerType, ownerId, ownerRef, kind, status, reason, expiresAt, rows, uploadedBy }) {
  const exists = await Document.findOne({ ownerType, ownerId, kind });
  if (exists) return false;

  const svg = makeDocumentSvg(kind, rows);
  const file = await uploadDocumentImage(svg, `sample-${kind}`);

  try {
    const document = await Document.create({
      ownerType,
      ownerId,
      kind,
      file,
      reviewStatus: status,
      rejectReason: reason || "",
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      uploadedBy,
    });

    if (ownerRef) {
      await ownerRef.updateOne({ $addToSet: { documentIds: document._id } });
    }
  } catch (error) {
    await deleteImages([file]);
    throw error;
  }
  return true;
}

function personRows(kind, person, extra) {
  if (kind === "licence") {
    return [
      { label: "Name", value: person.name },
      { label: "Licence number", value: extra.licenceNumber || "SAMPLE0000000000" },
      { label: "Valid till", value: formatDate(extra.expiresAt || "2035-01-01") },
      { label: "Class of vehicle", value: "LMV, MCWG" },
    ];
  }

  const lastDigits = person.phone.slice(-4);
  return [
    { label: "Name", value: person.name },
    { label: "ID number", value: `XXXX XXXX ${lastDigits}` },
    { label: "Year of birth", value: "1994" },
    { label: "Issued by", value: "Sample Authority" },
  ];
}

function carRows(kind, car, item) {
  if (kind === "insurance") {
    return [
      { label: "Vehicle", value: `${car.displayName} - ${car.registration}` },
      { label: "Insurer", value: item.insurer || "Sample Insurance" },
      { label: "Policy number", value: `SMP/${car.registration}/2026` },
      { label: "Valid till", value: formatDate(item.expiresAt) },
    ];
  }
  if (kind === "pollution") {
    return [
      { label: "Vehicle", value: `${car.displayName} - ${car.registration}` },
      { label: "Fuel", value: car.fuel.toUpperCase() },
      { label: "Result", value: "PASS" },
      { label: "Valid till", value: formatDate(item.expiresAt) },
    ];
  }
  return [
    { label: "Registration number", value: car.registration },
    { label: "Vehicle", value: `${car.displayName} (${car.year})` },
    { label: "Fuel / Seats", value: `${car.fuel.toUpperCase()} / ${car.seats}` },
    { label: "Valid till", value: formatDate(item.expiresAt) },
  ];
}

async function seedDocuments() {
  let created = 0;

  for (const item of personDocuments) {
    const user = await User.findOne({ email: item.email });
    if (!user) continue;

    let ownerId = user._id;
    let ownerRef = null;
    let expiresAt = item.expiresAt;
    let extra = { licenceNumber: item.licenceNumber, expiresAt: item.expiresAt };

    if (item.ownerType === "driver") {
      const driver = await Driver.findOne({ userId: user._id });
      if (!driver) continue;
      ownerId = driver._id;
      ownerRef = driver;
      if (item.kind === "licence") {
        expiresAt = driver.licenceExpiry;
        extra = { licenceNumber: driver.licenceNumber, expiresAt: driver.licenceExpiry };
      }
    }

    const added = await saveSampleDocument({
      ownerType: item.ownerType,
      ownerId,
      ownerRef,
      kind: item.kind,
      status: item.status,
      reason: item.reason,
      expiresAt,
      rows: personRows(item.kind, user, extra),
      uploadedBy: user._id,
    });
    if (added) created++;
  }

  const admin = await User.findOne({ role: ROLES.ADMIN });
  if (!admin) {
    console.log("No admin account found, so car papers were skipped. Run npm run create-admin first.");
  } else {
    for (const item of carDocuments) {
      const car = await Car.findOne({ registration: item.registration });
      if (!car) continue;

      const added = await saveSampleDocument({
        ownerType: "car",
        ownerId: car._id,
        ownerRef: car,
        kind: item.kind,
        status: item.status,
        expiresAt: item.expiresAt,
        rows: carRows(item.kind, car, item),
        uploadedBy: admin._id,
      });
      if (added) created++;
    }
  }

  console.log(`Documents: ${personDocuments.length + carDocuments.length} (${created} new)`);
}

async function main() {
  await connectDatabase();
  console.log("Adding sample data...\n");

  const savedLocations = await seedLocations();
  const savedCategories = await seedCategories();
  const savedCustomers = await seedCustomers();
  await seedDrivers(savedLocations);
  await seedCars(savedLocations, savedCategories);
  await seedReviews(savedCustomers);
  await seedDocuments();

  console.log(`\nDone. Sample users can log in with the password "${SEED_PASSWORD}".`);
  await mongoose.connection.close();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.connection.close();
  process.exit(1);
});
