import { z } from "zod";

function text(max, message = "Required") {
  return z.string({ error: message }).trim().min(1, message).max(max);
}
const image = z.object({
  url: z
    .string()
    .trim()
    .url()
    .refine((u) => u.startsWith("https://"), "Image link must start with https://"),
  publicId: z.string().trim().max(300).default(""),
});
function list(max = 30) {
  return z.array(z.string().trim().min(1).max(300)).max(max).default([]);
}

export const tripSchema = z.object({
  title: text(120, "Title is required"),
  summary: z.string().trim().max(300).default(""),
  description: z.string().trim().max(4000).default(""),
  places: list(),
  banner: image.nullable().optional(),
  images: z
    .array(
      z.object({
        url: z
          .string()
          .trim()
          .url()
          .refine((u) => u.startsWith("https://"), "Image link must start with https://"),
        publicId: z.string().trim().max(300).default(""),
      })
    )
    .max(12)
    .default([]),
  startDate: z.coerce.date({ error: "Choose the trip date" }),
  days: z.coerce.number({ error: "Enter the number of days" }).int().min(1).max(60),
  maxMembers: z.coerce.number({ error: "Enter the number of members" }).int().min(1).max(1000),
  pricePerMember: z.coerce.number({ error: "Enter the price" }).int().min(0).max(10000000),
  benefits: list(),
  rules: list(),
  status: z.enum(["open", "closed"]).default("open"),
});
export const updateTripSchema = tripSchema.partial();

export const bookTripSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100),
  email: z.string().trim().email("Enter a valid email").max(200),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s-]{7,17}$/, "Enter a valid phone number"),
  members: z.coerce
    .number({ error: "Enter how many members" })
    .int()
    .min(1, "At least 1 member")
    .max(50),
  note: z.string().trim().max(1000).default(""),
});

export const bookingStatusSchema = z.object({
  status: z.enum(["pending", "confirmed", "cancelled"]),
});
