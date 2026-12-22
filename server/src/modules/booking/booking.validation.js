import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD");

export const bookingStatusSchema = z.object({
  status: z.enum(["confirmed", "cancelled", "completed"], { error: "Choose a valid status" }),
});

export const createBookingSchema = z.object({
  carId: objectId,
  startDate: day,
  endDate: day,
  drivingOption: z.enum(["self", "driver"]),
  pricingType: z.enum(["daily", "perKm"]).optional(),
  pickupTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a pickup time"),
  pickupAddress: z.string().trim().max(200).optional(),
  note: z.string().trim().max(500).optional(),
  estimatedKm: z.coerce.number().min(0).max(100000).optional(),
});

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

// The admin types the amount in rupees
export const paymentSchema = z.object({
  amount: z.coerce.number({ error: "Enter the amount" }).positive("Amount must be more than 0").max(10000000, "Amount is too large"),
  method: z.enum(["cash", "online"], { error: "Choose cash or online" }),
  reference: z.string().trim().max(60).optional(),
  note: z.string().trim().max(200).optional(),
});

// returnDate is the day the car came back. penaltyPerDay (rupees) is optional: the server has a default.
export const returnSchema = z.object({
  returnDate: day,
  penaltyPerDay: z.coerce.number().min(0, "Penalty cannot be negative").max(1000000).optional(),
});
