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
