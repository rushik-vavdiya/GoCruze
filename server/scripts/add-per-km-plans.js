import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { Car } from "../src/modules/car/car.model.js";

const dryRun = process.argv.includes("--dry-run");
function rupees(paise) {
  return `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
}

function perKmPlan(daily) {
  const perKmRupees = Math.max(8, Math.round(daily.ratePaise / 100 / 200));
  return {
    drivingOption: daily.drivingOption,
    pricingType: "perKm",
    ratePaise: perKmRupees * 100,
    minimumBlockPaise: Math.round((daily.ratePaise * 0.8) / 100) * 100,
    allowancePaise: daily.allowancePaise || 0,
    isActive: true,
  };
}

async function addPerKmPlans() {
  await connectDatabase();

  const cars = await Car.find();
  let changed = 0;

  for (const car of cars) {
    const added = [];

    for (const daily of car.plans) {
      if (daily.pricingType !== "daily") {
        continue;
      }
      const exists = car.plans.some(
        (plan) => plan.pricingType === "perKm" && plan.drivingOption === daily.drivingOption
      );
      if (exists) {
        continue;
      }

      const plan = perKmPlan(daily);
      car.plans.push(plan);
      added.push(
        `${plan.drivingOption}: ${rupees(plan.ratePaise)}/km, minimum ${rupees(plan.minimumBlockPaise)}`
      );
    }

    if (!added.length) {
      console.log(
        `Skipped ${car.displayName}: per-km plan already exists or there is no per-day plan`
      );
      continue;
    }

    if (!dryRun) {
      await car.save();
    }
    changed += 1;
    console.log(`${dryRun ? "Would update" : "Updated"} ${car.displayName} -> ${added.join("; ")}`);
  }

  console.log(
    `\n${dryRun ? "Cars that would change" : "Cars updated"}: ${changed} of ${cars.length}`
  );
  await mongoose.disconnect();
}

addPerKmPlans().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect();
  process.exit(1);
});
