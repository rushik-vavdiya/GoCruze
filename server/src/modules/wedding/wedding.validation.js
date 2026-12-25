import { z } from "zod";

const DAY = 86400000;
function text(max, message) {
  return z.string({ error: message }).trim().min(1, message).max(max);
}
const day = z
  .string({ error: "Choose the wedding date" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the wedding date")
  .refine((v) => {
    const d = new Date(`${v}T00:00:00.000Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
  }, "This date does not exist")
  .transform((v) => new Date(`${v}T00:00:00.000Z`));
const money = z.coerce
  .number({ error: "Enter an amount" })
  .int("Enter a whole number")
  .min(0, "Enter an amount")
  .max(100000000);
const count = z.coerce.number({ error: "Enter a number" }).int().min(1).max(50);

export const createWeddingSchema = z.object({
  kind: z.enum(["helicopter", "convoy"]),
  package: text(120, "Choose a package"),
  details: z.string().trim().max(500).default(""),
  count,
  date: day.refine(
    (d) => d.getTime() > Date.now() - 2 * DAY,
    "Choose a date that is not in the past"
  ),
  city: text(100, "Enter the city"),
  place: text(200, "Enter the place"),
  name: z.string().trim().min(2, "Enter your name").max(100),
  email: z.string().trim().email("Enter a valid email").max(200),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s-]{7,17}$/, "Enter a valid phone number"),
  note: z.string().trim().max(2000).default(""),
  shownPrice: money.default(0),
});

export const updateWeddingSchema = z
  .object({
    status: z.enum(["pending", "confirmed", "completed", "cancelled"]),
    date: day,
    city: text(100, "Enter the city"),
    place: text(200, "Enter the place"),
    count,
    finalPrice: money.nullable(),
    paid: money,
    adminNote: z.string().trim().max(2000),
  })
  .partial();
