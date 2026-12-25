import { z } from "zod";

export const applyDriverSchema = z.object({
  licenceNumber: z
    .string({ error: "Licence number is required" })
    .trim()
    .min(5, "Licence number is required"),
  licenceExpiry: z.coerce.date({ error: "Licence expiry date is required" }),
  locationId: z
    .string({ error: "Please choose a location" })
    .regex(/^[a-f\d]{24}$/i, "Please choose a location"),
  experienceYears: z.coerce.number().min(0).optional(),
});

export const driverStatusSchema = z.object({
  status: z.enum(["active", "unavailable", "retired"]),
});

export const rejectDriverSchema = z.object({
  reason: z.string({ error: "Please write a reason" }).trim().min(3, "Please write a reason"),
});
