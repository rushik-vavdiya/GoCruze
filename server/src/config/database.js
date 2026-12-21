import mongoose from "mongoose";
import { env } from "./env.js";

// dbName keeps this project in its own database, even on a shared cluster.
export const connectDatabase = async () => {
  await mongoose.connect(env.MONGODB_URI, { dbName: env.DB_NAME });
  console.log(`MongoDB connected (database: ${env.DB_NAME})`);
};
