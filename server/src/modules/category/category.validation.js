import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  slug: z.string().trim().max(80).optional(),
  description: z.string().trim().max(500).optional(),
  // Forms sent with an image send these as text
  parentId: z.preprocess((value) => (value === "" || value === "null" ? null : value), objectId.nullable().optional()),
  active: z.preprocess((value) => {
    if (value === "true") return true;
    if (value === "false") return false;
    return value;
  }, z.boolean().optional()),
});

export const updateCategorySchema = createCategorySchema.partial().extend({
  removeImage: z.preprocess((value) => value === true || value === "true", z.boolean().optional()),
});
