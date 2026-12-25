import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
function realDay(text) {
  const d = new Date(`${text}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(text);
}
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD")
  .refine(realDay, "This date does not exist");

export const bookingStatusSchema = z.object({
  status: z.enum(["confirmed", "cancelled", "completed"], { error: "Choose a valid status" }),
});

export const bookingDriverSchema = z.object({
  driverId: z
    .string({ error: "Choose a driver" })
    .regex(/^[a-f\d]{24}$/i, "Choose a driver")
    .nullable(),
});

export const finishAnswerSchema = z.object({
  agree: z.boolean({ error: "Choose yes or no" }),
  note: z.string().trim().max(300).optional(),
});

export const startCheckSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true) }),
  z.object({
    ok: z.literal(false),
    who: z.enum(["driver", "customer", "both"], { error: "Choose whose photo is wrong" }),
    note: z.string({ error: "Say what is wrong" }).trim().min(2, "Say what is wrong").max(200),
  }),
]);
export const carAnswerSchema = z
  .object({
    agree: z.boolean({ error: "Choose yes or no" }),
    note: z.string().trim().max(300).optional(),
  })
  .refine((v) => v.agree || (v.note || "").length > 1, {
    path: ["note"],
    message: "Tell us what is not right",
  });

export const papersCheckSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true) }),
  z.object({
    ok: z.literal(false),
    which: z.enum(["licence", "idProof", "both"], { error: "Choose which one is wrong" }),
    note: z.string({ error: "Say what is wrong" }).trim().min(2, "Say what is wrong").max(200),
  }),
]);

export const driverRatingSchema = z.object({
  stars: z
    .number({ error: "Please choose a star rating" })
    .int()
    .min(1, "Please choose a star rating")
    .max(5, "Rating must be from 1 to 5"),
  comment: z.string().trim().max(500).optional(),
});

function toBoolean(value) {
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  return value;
}

export const createBookingSchema = z.object({
  carId: objectId,
  startDate: day,
  endDate: day,
  drivingOption: z.enum(["self", "driver"]),
  pricingType: z.enum(["daily", "perKm"]).optional(),
  pickupTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a pickup time"),
  pickupAddress: z.string().trim().max(200).optional(),
  shareLocation: z.preprocess(toBoolean, z.boolean().optional()),
  note: z.string().trim().max(500).optional(),
  estimatedKm: z.coerce.number().min(0).max(100000).optional(),
  agreed: z.preprocess(toBoolean, z.boolean().optional()),
  termsVersion: z.coerce.number().int().min(1).optional(),
});

function empty(schema) {
  return z.preprocess((v) => (v === "" || v === null ? undefined : v), schema);
}
const meterKm = z.coerce
  .number({ error: "Enter what the car meter shows" })
  .min(0, "The meter cannot be below 0")
  .max(10000000, "This meter reading is too large");

export const meterProofSchema = z.object({
  when: z.enum(["start", "end"], { error: "Choose start or end" }),
  km: empty(meterKm),
});
export const handOverSchema = z.object({ km: empty(meterKm) });
export const takeBackSchema = z
  .object({
    km: empty(meterKm),
    ok: z
      .enum(["true", "false"], { error: "Choose how the car is" })
      .transform((v) => v === "true"),
    note: z.string().trim().max(300).optional(),
  })
  .refine((v) => v.ok || (v.note || "").length > 1, {
    path: ["note"],
    message: "Write what the problem is",
  });
export const fuelSchema = z.object({
  fuel: z.enum(["petrol", "diesel", "cng", "electric"], { error: "Choose the fuel" }),
  amount: empty(
    z.coerce
      .number({ error: "Enter the amount" })
      .min(1, "Enter at least ₹1")
      .max(50000, "This amount is too large")
  ),
  km: empty(meterKm.optional()),
  note: z.string().trim().max(200).optional(),
  want: empty(z.enum(["rent", "back"], { error: "Choose how you want the money back" }).optional()),
  pair: empty(z.string().max(40).optional()),
});
export const photoSchema = z.object({ what: z.enum(["meter", "fuel"]), key: z.string().max(40) });
export const fuelAnswerSchema = z.object({
  answer: z.enum(["rent", "cash", "online", "salary", "reject", "undo"], {
    error: "Choose an answer",
  }),
  use: z.enum(["customer", "driver"]).optional(),
  sure: z.boolean().optional(),
  note: z.string().trim().max(200).optional(),
});

export const proofCheckSchema = z.object({ note: z.string().trim().max(200).optional() });

const odometer = z.coerce
  .number({ error: "Enter the odometer reading" })
  .min(0, "Odometer reading cannot be negative")
  .max(10000000, "Odometer reading is too large");

export const startTripSchema = z.object({
  startOdometer: odometer,
  note: z.string().trim().max(500).optional(),
});

export const endTripSchema = z.object({
  startOdometer: odometer.optional(),
  endOdometer: odometer,
  note: z.string().trim().max(500).optional(),
});

export const paymentSchema = z.object({
  amount: z.coerce
    .number({ error: "Enter the amount" })
    .positive("Amount must be more than 0")
    .max(10000000, "Amount is too large"),
  method: z.enum(["cash", "online"], { error: "Choose cash or online" }),
  reference: z.string().trim().max(60).optional(),
  note: z.string().trim().max(200).optional(),
});

export const returnSchema = z.object({
  returnDate: day,
  penaltyPerDay: z.coerce.number().min(0, "Penalty cannot be negative").max(1000000).optional(),
});
