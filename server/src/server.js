import app from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";
import mongoose from "mongoose";
import { startLive, stopLive } from "./live.js";
import { startReminders } from "./modules/notification/notification.reminders.js";

async function start() {
  try {
    await connectDatabase();
    const server = app.listen(env.PORT, () => {
      console.log(`Auth API running on http://localhost:${env.PORT}`);
    });

    startLive(server);
    startReminders();

    const shutdown = () => {
      stopLive();
      server.close(async () => {
        await mongoose.connection.close();
        process.exit(0);
      });
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    console.error("Server failed to start:", error.message);
    process.exit(1);
  }
}

start();
