import { ApiError } from "../../utils/ApiError.js";
import { ServicePage } from "./servicepage.model.js";
import { schemas } from "./servicepage.validation.js";

function checkKey(key) {
  if (!schemas[key]) {
    throw new ApiError(404, "Page not found");
  }
}

export async function get(key) {
  checkKey(key);
  const page = await ServicePage.findOne({ key }).lean();
  return { key, content: page?.content || null, updatedAt: page?.updatedAt || null };
}

export async function save(key, body, userId) {
  checkKey(key);
  const parsed = schemas[key].safeParse(body);
  if (!parsed.success) {
    const errors = parsed.error.issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    }));
    throw new ApiError(400, `${errors[0].field}: ${errors[0].message}`, { errors });
  }

  if (key === "convoy") {
    const ids = new Set(parsed.data.cars.map((c) => c.id));
    for (const pack of parsed.data.packages) {
      for (const carId of Object.keys(pack.cars)) {
        if (!ids.has(carId)) {
          throw new ApiError(400, `Package "${pack.name}" uses a car that is not in the cars list`);
        }
      }
    }
  }

  const page = await ServicePage.findOneAndUpdate(
    { key },
    { content: parsed.data, updatedBy: userId },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean();
  return { key, content: page.content, updatedAt: page.updatedAt };
}

export async function reset(key) {
  checkKey(key);
  await ServicePage.deleteOne({ key });
}
