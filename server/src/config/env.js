import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  APP_NAME: z.string().default("My App"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(5050),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  DB_NAME: z.string().default("my_app"),
  FRONTEND_URL: z.string().url(),

  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  REFRESH_TOKEN_EXPIRES_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  COOKIE_SAME_SITE: z.enum(["strict", "lax", "none"]).default("lax"),

  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),

  MAIL_HOST: z.string().min(1),
  MAIL_PORT: z.coerce.number().int().default(587),
  MAIL_FROM_EMAIL: z.string().email(),
  MAIL_PASSWORD: z.string().min(1),
  MAIL_FROM_NAME: z.string().optional(),
  MAIL_LOG_ONLY: z.stringbool().default(false),

  VAPID_PUBLIC_KEY: z.string().default(""),
  VAPID_PRIVATE_KEY: z.string().default(""),
  VAPID_SUBJECT: z.string().default("https://gocruze.vercel.app"),

  GEMINI_API_KEY: z.string().default(""),
  GEMINI_MODEL: z
    .string()
    .default("gemini-3.5-flash-lite,gemini-flash-lite-latest,gemini-3.6-flash"),

  OTP_EXPIRES_MINUTES: z.coerce.number().int().min(1).max(60).default(10),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid .env values:", z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  MAIL_FROM_NAME: parsed.data.MAIL_FROM_NAME || parsed.data.APP_NAME,
};
export const isProduction = env.NODE_ENV === "production";
