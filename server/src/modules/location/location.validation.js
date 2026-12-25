import { z } from "zod";

function required(message) {
  return z.string({ error: message }).trim().min(1, message).max(100);
}

const addressSchema = z.object({
  country: required("Please choose a country"),
  state: required("Please choose a state"),
  city: required("Please choose a city"),
  pincode: z.string().trim().max(12).optional(),
});

export const createLocationSchema = z.object({
  name: z.string({ error: "Name is required" }).trim().min(1, "Name is required").max(80),
  address: z.object(addressSchema.shape, { error: "Please choose country, state and city" }),
  timezone: z.string().trim().optional(),
  coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).optional(),
  active: z.boolean().optional(),
});

export const updateLocationSchema = createLocationSchema
  .extend({
    address: addressSchema.partial(),
  })
  .partial();
