// Copies each car's photos (seed-data/car-photos.js) to Cloudinary and saves them on the car,
// replacing its old photos. Cars not in the database are skipped.
//
//   npm run update-car-images                 (all cars in the list)
//   npm run update-car-images -- GJ01AU2408   (only these number plates)
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { Car } from "../src/modules/car/car.model.js";
import { uploadImage, deleteImages } from "../src/modules/upload/upload.service.js";
import { carPhotos, carCreatedAt } from "./seed-data/car-photos.js";

async function download(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await fetch(url);
    if (response.ok) return Buffer.from(await response.arrayBuffer());
    if (attempt === 3) throw new Error(`Download failed (${response.status})`);
    await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
  }
}

const only = process.argv.slice(2);

async function run() {
  await connectDatabase();
  for (const [registration, urls] of Object.entries(carPhotos)) {
    if (only.length && !only.includes(registration)) continue;
    const car = await Car.findOne({ registration });
    if (!car) {
      console.log(`Skipped ${registration}: not in the database`);
      continue;
    }

    const images = [];
    try {
      for (const url of urls) {
        images.push(await uploadImage({ buffer: await download(url) }, car.displayName, "cars"));
      }
    } catch (error) {
      await deleteImages(images); // do not leave half-uploaded photos behind
      console.log(`Failed ${car.displayName}: ${error.message} (old photos kept)`);
      continue;
    }

    const old = car.images;
    car.images = images;
    await car.save();
    if (carCreatedAt[registration]) {
      // write straight to the collection so Mongoose does not reset the created date
      await Car.collection.updateOne({ _id: car._id }, { $set: { createdAt: new Date(carCreatedAt[registration]) } });
    }
    await deleteImages(old);
    console.log(`Updated ${car.displayName}: ${images.length} photos on Cloudinary`);
  }
  await mongoose.disconnect();
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
