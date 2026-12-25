import { z } from "zod";

export const createMessageSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100),
  email: z.string().trim().email("Enter a valid email").max(200),
  phone: z.string().trim().max(20).optional(),
  topic: z.string().trim().max(60).optional(),
  message: z.string().trim().min(10, "Write at least 10 characters").max(3000),
});

export const replyMessageSchema = z.object({
  subject: z.string().trim().max(200).optional(),
  body: z.string().trim().min(2, "Write a reply").max(5000),
});

export const answerMessageSchema = z.object({
  body: z.string().trim().min(2, "Write your message").max(3000),
});

export const updateMessageSchema = z.object({
  status: z.enum(["new", "read", "replied"]),
});
