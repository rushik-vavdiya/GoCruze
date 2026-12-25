import { z } from "zod";

export const createReviewSchema = z.object({
  rating: z
    .number()
    .int()
    .min(1, "Rating must be from 1 to 5")
    .max(5, "Rating must be from 1 to 5"),
  comment: z.string().trim().max(1000).optional(),
});

export const updateReviewSchema = createReviewSchema
  .extend({
    status: z.enum(["published", "hidden"]),
  })
  .partial();
