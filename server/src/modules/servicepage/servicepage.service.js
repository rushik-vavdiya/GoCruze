import { ApiError } from "../../utils/ApiError.js";
import { ServicePage } from "./servicepage.model.js";
import { schemas } from "./servicepage.validation.js";

const checkKey = (key) => {
  if (!schemas[key]) throw new ApiError(404, "Page not found");
};

// content is null when nothing was saved: the website then uses its built-in defaults.
export const get = async (key) => {
  checkKey(key);
  const page = await ServicePage.findOne({ key }).lean();
  return { key, content: page?.content || null, updatedAt: page?.updatedAt || null };
};

export const save = async (key, body, userId) => {
  checkKey(key);
  const parsed = schemas[key].safeParse(body);
  if (!parsed.success) {
    const errors = parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
    throw new ApiError(400, `${errors[0].field}: ${errors[0].message}`, { errors });
  }

  // Every car used in a convoy package must exist in the cars list.
  if (key === "convoy") {
    const ids = new Set(parsed.data.cars.map((c) => c.id));
    for (const pack of parsed.data.packages) {
      for (const carId of Object.keys(pack.cars)) {
        if (!ids.has(carId)) throw new ApiError(400, `Package "${pack.name}" uses a car that is not in the cars list`);
      }
    }
  }

  const page = await ServicePage.findOneAndUpdate(
    { key },
    { content: parsed.data, updatedBy: userId },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean();
  return { key, content: page.content, updatedAt: page.updatedAt };
};

// Back to the built-in defaults
export const reset = async (key) => {
  checkKey(key);
  await ServicePage.deleteOne({ key });
};
