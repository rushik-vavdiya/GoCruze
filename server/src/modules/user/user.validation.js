import { z } from "zod";
import { nameField, phoneField } from "../auth/auth.validation.js";

export const updateProfileSchema = z
  .object({
    name: nameField.optional(),
    phone: phoneField.optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "Nothing to update",
  });

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Password is required"),
});
