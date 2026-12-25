import crypto from "node:crypto";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import { Otp } from "./otp.model.js";

const MAX_ATTEMPTS = 5;
const RESEND_WAIT_SECONDS = 60;

function hashCode(code) {
  return crypto.createHmac("sha256", env.JWT_ACCESS_SECRET).update(code).digest("hex");
}

export async function createOtp(userId, purpose) {
  const existing = await Otp.findOne({ user: userId, purpose });
  if (existing) {
    const secondsAgo = (Date.now() - existing.updatedAt.getTime()) / 1000;
    if (secondsAgo < RESEND_WAIT_SECONDS) {
      const wait = Math.ceil(RESEND_WAIT_SECONDS - secondsAgo);
      throw new ApiError(429, `Please wait ${wait}s before asking for a new code`, {
        code: "OTP_COOLDOWN",
      });
    }
  }

  const code = crypto.randomInt(100000, 1000000).toString();
  await Otp.findOneAndUpdate(
    { user: userId, purpose },
    {
      codeHash: hashCode(code),
      attempts: 0,
      expiresAt: new Date(Date.now() + env.OTP_EXPIRES_MINUTES * 60 * 1000),
    },
    { upsert: true }
  );
  return code;
}

async function countWrongTry(otp) {
  otp.attempts += 1;
  if (otp.attempts >= MAX_ATTEMPTS) {
    await otp.deleteOne();
    throw new ApiError(429, "Too many wrong tries. Please request a new code.", {
      code: "OTP_EXPIRED",
    });
  }
  await otp.save();

  const left = MAX_ATTEMPTS - otp.attempts;
  let word = "tries";
  if (left === 1) {
    word = "try";
  }
  throw new ApiError(400, `Wrong code. ${left} ${word} left.`, { code: "OTP_INVALID" });
}

export async function verifyOtp(userId, purpose, code) {
  const otp = await Otp.findOne({ user: userId, purpose });

  if (!otp || otp.expiresAt < new Date()) {
    throw new ApiError(400, "Code expired. Please request a new one.", { code: "OTP_EXPIRED" });
  }

  const saved = Buffer.from(otp.codeHash);
  const given = Buffer.from(hashCode(String(code)));
  if (!crypto.timingSafeEqual(saved, given)) {
    await countWrongTry(otp);
  }

  await otp.deleteOne();
}
