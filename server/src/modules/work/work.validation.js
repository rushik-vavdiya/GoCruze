import { z } from "zod";

const id = z.string({ error: "Choose a job" }).regex(/^[a-f\d]{24}$/i, "Choose a job");
const km = z.coerce
  .number({ error: "Enter what the car meter shows" })
  .min(0, "The meter cannot be below 0")
  .max(10000000, "This meter reading is too large");
function rupees(max) {
  return z.coerce
    .number({ error: "Enter the amount" })
    .min(0, "The amount cannot be below 0")
    .max(max, "This amount is too large");
}

function needed(schema) {
  return z.preprocess((value) => (value === "" || value === null ? undefined : value), schema);
}

export const clockInSchema = z.object({ bookingId: id, startKm: needed(km.optional()) });
export const startPhotoSchema = z.object({ bookingId: id, startKm: needed(km) });
export const carCheckSchema = z
  .object({
    bookingId: id,
    ok: z.boolean({ error: "Choose how the car is" }),
    note: z.string().trim().max(300).optional(),
  })
  .refine((v) => v.ok || (v.note || "").length > 1, {
    path: ["note"],
    message: "Write what the problem is",
  });
export const clockOutSchema = z.object({
  endKm: needed(km),
  finished: z
    .union([z.boolean(), z.enum(["true", "false"]).transform((v) => v === "true")])
    .default(false),
});
export const finishSchema = z.object({ bookingId: id });
export const fixShiftSchema = z.object({
  startKm: needed(km),
  endKm: needed(km),
  endAt: z.iso.datetime({ offset: true, error: "Choose the clock out time" }).optional(),
});
export const paySchema = z.object({
  payType: z.enum(["perKm", "perDay"], { error: "Choose how the driver is paid" }),
  perKm: needed(rupees(1000)),
  perDay: needed(rupees(100000)),
});
export const salarySchema = z.object({
  amount: needed(
    z.coerce
      .number({ error: "Enter the amount" })
      .min(1, "Enter at least ₹1")
      .max(10000000, "This amount is too large")
  ),
  method: z.enum(["cash", "online"], { error: "Choose cash or online" }),
  note: z.string().trim().max(200).optional(),
});
