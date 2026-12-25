import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import v1Routes from "./routes/v1.routes.js";
import chatbotRoutes from "./modules/chatbot/chatbot.routes.js";
import { apiLimiter } from "./middlewares/rateLimit.middleware.js";
import { cachePublicData } from "./middlewares/cache.middleware.js";
import { notFound, errorHandler } from "./middlewares/error.middleware.js";

const app = express();

app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(compression());
app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use("/api/v1/chatbot", express.json({ limit: "2mb" }), chatbotRoutes);
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));
app.use(cookieParser());

app.use("/api/v1", apiLimiter, cachePublicData, v1Routes);

app.use(notFound);
app.use(errorHandler);

export default app;
