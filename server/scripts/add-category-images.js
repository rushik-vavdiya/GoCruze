// Gives every category a related photo (Hatchback, Sedan, SUV, MUV, Electric, Luxury),
// so the home page category tiles show a style photo instead of a car from the fleet.
// Categories that already have an image are left alone, unless you pass --force.
//
//   npm run add-category-images
//   npm run add-category-images -- --force
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { Category } from "../src/modules/category/category.model.js";
import { categories } from "./seed-data/categories.js";

const force = process.argv.includes("--force");

async function run() {
  await connectDatabase();
  for (const item of categories) {
    const category = await Category.findOne({ slug: item.slug });
    if (!category) {
      console.log(`Skipped ${item.name}: not in the database`);
      continue;
    }
    if (category.image?.url && !force) {
      console.log(`Kept ${item.name}: already has an image`);
      continue;
    }
    category.image = item.image;
    await category.save();
    console.log(`Updated ${item.name}`);
  }
  await mongoose.disconnect();
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
