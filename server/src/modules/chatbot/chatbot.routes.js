import { Router } from "express";
import { z } from "zod";
import * as chatbot from "./chatbot.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { chatbotLimiter } from "../../middlewares/rateLimit.middleware.js";

const askSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "bot"]), text: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(12),
  photo: z.string().max(1_500_000).optional(),
});

async function askChatbot(req, res) {
  const data = await chatbot.reply(req.body);
  sendResponse(res, 200, "Reply", data);
}

const router = Router();
router.post("/", chatbotLimiter, validate(askSchema), asyncHandler(askChatbot));
export default router;
