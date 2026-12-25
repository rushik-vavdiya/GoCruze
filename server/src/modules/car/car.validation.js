import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

function parseJson(value) {
  if (typeof value !== "string") {
    return value;
  }
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function parseList(value) {
  if (typeof value !== "string" || value.trim().startsWith("[")) {
    return parseJson(value);
  }
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function cleanPlate(value) {
  if (typeof value !== "string") {
    return value;
  }
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function isValidPlate(plate) {
  const normal = /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/;
  const bharat = /^\d{2}BH\d{4}[A-Z]{1,2}$/;
  return normal.test(plate) || bharat.test(plate);
}

const planSchema = z.object({
  drivingOption: z.enum(["self", "driver"]),
  pricingType: z.enum(["daily", "perKm"]),
  ratePaise: z.number().int().min(1),
  minimumBlockPaise: z.number().int().min(0).optional(),
  allowancePaise: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const createCarSchema = z.object({
  registration: z.preprocess(
    cleanPlate,
    z.string({ error: "Number plate is required" }).refine(isValidPlate, {
      message: "Enter a valid number plate, for example KA 01 AB 1234",
    })
  ),
  make: z.string().trim().min(1, "Make is required"),
  model: z.string().trim().min(1, "Model is required"),
  displayName: z.string().trim().min(1, "Display name is required"),
  year: z.coerce.number().int().min(1990, "Year is not valid"),
  categoryId: objectId.optional(),
  locationId: objectId.optional(),
  fuel: z.enum(["petrol", "diesel", "cng", "electric", "hybrid"]),
  transmission: z.enum(["manual", "automatic"]),
  seats: z.coerce.number().int().min(1, "Seats must be at least 1"),
  colour: z.string().trim().optional(),
  description: z.string().trim().max(2000).optional(),
  features: z.preprocess(parseList, z.array(z.string().trim())).optional(),
  insuranceExpiry: z.coerce.date().optional(),
  registrationExpiry: z.coerce.date().optional(),
  plans: z.preprocess(parseJson, z.array(planSchema)).optional(),
  status: z.enum(["available", "maintenance", "unavailable", "retired"]).optional(),
  availability: z.enum(["available", "not_available", "in_service"]).optional(),
});

export const updateCarSchema = createCarSchema.partial();
