import { z } from "zod";

export const createDocumentSchema = z.object({
  ownerType: z.enum(["car", "driver"], { error: "Owner type must be car or driver" }),
  ownerId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Invalid owner id")
    .optional(),
  kind: z.enum(["licence", "idProof", "insurance", "registration", "pollution", "other"], {
    error: "Please choose a document type",
  }),
  expiresAt: z.coerce.date().optional(),
});

export const rejectDocumentSchema = z.object({
  reason: z.string({ error: "Please write a reason" }).trim().min(3, "Please write a reason"),
});
