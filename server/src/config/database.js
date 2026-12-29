import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDatabase() {
  await mongoose.connect(env.MONGODB_URI, { dbName: env.DB_NAME, maxPoolSize: 20 });
  console.log(`MongoDB connected (database: ${env.DB_NAME})`);
}
