// Adds the 10 Shopify cars to the database. Safe to run again: a car whose
// number plate already exists is skipped.
//
//   npm run import-cars
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { Location } from "../src/modules/location/location.model.js";
import { Category } from "../src/modules/category/category.model.js";
import { Car } from "../src/modules/car/car.model.js";
import { uploadImage } from "../src/modules/upload/upload.service.js";
import { locations } from "./seed-data/locations.js";
import { categories } from "./seed-data/categories.js";
import { shopifyCars } from "./seed-data/shopify-cars.js";

async function findOrCreateLocation(name) {
  let location = await Location.findOne({ name });
  if (location) return location;

  const item = locations.find((entry) => entry.name === name);
  if (!item) throw new Error(`Unknown location "${name}"`);
  location = await Location.create(item);
  console.log(`  Created location ${name}`);
  return location;
}

async function findOrCreateCategory(slug) {
  let category = await Category.findOne({ slug });
  if (category) return category;

  const item = categories.find((entry) => entry.slug === slug);
  if (!item) throw new Error(`Unknown category "${slug}"`);
  category = await Category.create(item);
  console.log(`  Created category ${slug}`);
  return category;
}

async function downloadImage(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed (${response.status})`);
  return Buffer.from(await response.arrayBuffer());
}

// Copy each photo to Cloudinary. If that fails, keep the original link.
async function getCarImages(car) {
  const images = [];
  const fileName = `${car.make} ${car.model}`;

  for (const url of car.images) {
    try {
      const buffer = await downloadImage(url);
      images.push(await uploadImage({ buffer, originalname: fileName }, fileName, "cars"));
    } catch (error) {
      console.log(`  Could not upload a photo of ${fileName}, using the link instead (${error.message})`);
      images.push({ url, publicId: "" });
    }
  }

  return images;
}

async function main() {
  await connectDatabase();
  console.log("Importing Shopify cars...\n");

  let created = 0;

  for (const item of shopifyCars) {
    const exists = await Car.findOne({ registration: item.registration });
    if (exists) {
      console.log(`  Skipped ${item.make} ${item.model} (${item.registration} already exists)`);
      continue;
    }

    console.log(`  Adding ${item.make} ${item.model} (${item.registration})...`);
    const location = await findOrCreateLocation(item.location);
    const category = await findOrCreateCategory(item.category);
    const images = await getCarImages(item);

    await Car.create({
      registration: item.registration,
      make: item.make,
      model: item.model,
      displayName: `${item.make} ${item.model}`,
      year: item.year,
      categoryId: category._id,
      locationId: location._id,
      fuel: item.fuel,
      transmission: item.transmission,
      seats: item.seats,
      colour: item.colour,
      description: item.description,
      features: item.features,
      images,
      plans: item.plans,
      status: "available",
      insuranceExpiry: new Date("2027-03-31"),
      registrationExpiry: new Date(`${item.year + 15}-03-31`),
    });
    created++;
  }

  console.log(`\nCars: ${shopifyCars.length} (${created} new)`);
  await mongoose.connection.close();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.connection.close();
  process.exit(1);
});
