import { z } from "zod";

function text(max = 300) {
  return z.string().trim().min(1, "Required").max(max);
}
function lines(max = 20) {
  return z.array(text(400)).max(max);
}
const money = z.coerce.number().int().min(0).max(100000000);
const id = z
  .string()
  .trim()
  .regex(/^[a-z0-9-]{1,30}$/, "Use lowercase letters, numbers and dashes");

const rules = z.array(z.object({ title: text(80), text: text(1200) })).max(20);

export const helicopterSchema = z.object({
  packages: z
    .array(
      z.object({
        id,
        name: text(80),
        flight: text(80),
        price: money,
        note: z.string().trim().max(300).default(""),
        featured: z.boolean().default(false),
        includes: lines(10),
      })
    )
    .min(1)
    .max(8),
  extras: z
    .array(
      z.object({
        label: text(160),
        price: z.union([money, text(160)]),
        unit: z.string().trim().max(40).optional(),
      })
    )
    .max(12),
  conditions: lines(20),
  rules,
  gallery: z
    .array(
      z.object({
        url: z
          .string()
          .trim()
          .url()
          .max(600)
          .refine((u) => u.startsWith("https://"), "Image link must start with https://"),
        alt: z.string().trim().max(200).default(""),
      })
    )
    .max(24)
    .default([]),
});

export const convoySchema = z.object({
  cars: z
    .array(
      z.object({ id, name: text(80), price: money, keyword: z.string().trim().max(40).default("") })
    )
    .min(1)
    .max(30),
  packages: z
    .array(
      z.object({
        id,
        name: text(80),
        tag: z.string().trim().max(40).default(""),
        featured: z.boolean().default(false),
        discount: z.coerce.number().min(0).max(50).default(0),
        cars: z.record(z.string(), z.coerce.number().int().min(1).max(50)),
        perks: lines(10),
      })
    )
    .min(1)
    .max(8),
  decorationPerCar: money,
  extraKm: money,
  extraHour: money,
  conditions: lines(20),
  rules,
});

export const schemas = { helicopter: helicopterSchema, convoy: convoySchema };
