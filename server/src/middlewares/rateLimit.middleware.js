import { rateLimit } from "express-rate-limit";

const limitMessage = (message) => ({ success: false, message, code: "TOO_MANY_REQUESTS" });

// Login / register: slows down password guessing
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limitMessage("Too many attempts. Please try again in 15 minutes."),
});

// OTP and email routes: stops code guessing and email spam
export const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limitMessage("Too many requests. Please try again later."),
});

// Whole API: a high safety limit
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 500,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limitMessage("Too many requests. Please slow down."),
});

// Contact form: stops spam messages
export const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limitMessage("Too many messages. Please try again later."),
});
