import { rateLimit, ipKeyGenerator } from "express-rate-limit";

function visitorKey(req) {
  return ipKeyGenerator(
    String(req.headers["x-forwarded-for"] || "")
      .split(",")[0]
      .trim() || req.ip
  );
}

function limitMessage(message) {
  return { success: false, message, code: "TOO_MANY_REQUESTS" };
}

function emailOf(req) {
  if (typeof req.body?.email !== "string") {
    return "";
  }
  return req.body.email.trim().toLowerCase().slice(0, 200);
}
function perEmail(limit, message) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    keyGenerator: (req) => `email:${emailOf(req)}`,
    skip: (req) => !emailOf(req),
    skipSuccessfulRequests: true,
    standardHeaders: false,
    legacyHeaders: false,
    message: limitMessage(message),
  });
}

const authVisitor = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  keyGenerator: visitorKey,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limitMessage("Too many attempts. Please try again in 15 minutes."),
});

const otpVisitor = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  keyGenerator: visitorKey,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limitMessage("Too many requests. Please try again later."),
});

export const authLimiter = [
  authVisitor,
  perEmail(20, "Too many attempts. Please try again in 15 minutes."),
];
export const otpLimiter = [otpVisitor, perEmail(15, "Too many requests. Please try again later.")];

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1500,
  keyGenerator: visitorKey,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limitMessage("Too many requests. Please slow down."),
});

export const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  keyGenerator: visitorKey,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limitMessage("Too many messages. Please try again later."),
});

export const messageLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => String(req.user._id),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limitMessage("Too many messages. Please try again later."),
});

export const chatbotLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  keyGenerator: visitorKey,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limitMessage("Too many messages. Please try again in a few minutes."),
});
