import { Router } from "express";
import authRoutes from "../modules/auth/auth.routes.js";
import userRoutes from "../modules/user/user.routes.js";
import adminRoutes from "../modules/admin/admin.routes.js";
import reviewRoutes from "../modules/review/review.routes.js";
import categoryRoutes from "../modules/category/category.routes.js";
import locationRoutes from "../modules/location/location.routes.js";
import carRoutes from "../modules/car/car.routes.js";
import uploadRoutes from "../modules/upload/upload.routes.js";
import driverRoutes from "../modules/driver/driver.routes.js";
import documentRoutes from "../modules/document/document.routes.js";
import placeRoutes from "../modules/place/place.routes.js";
import { liveFor } from "../live.js";
import bookingRoutes from "../modules/booking/booking.routes.js";
import statsRoutes from "../modules/stats/stats.routes.js";
import messageRoutes from "../modules/message/message.routes.js";
import servicePageRoutes from "../modules/servicepage/servicepage.routes.js";
import tripRoutes from "../modules/trip/trip.routes.js";
import weddingRoutes from "../modules/wedding/wedding.routes.js";
import notificationRoutes from "../modules/notification/notification.routes.js";
import helpRoutes from "../modules/help/help.routes.js";
import whereRoutes from "../modules/where/where.routes.js";
import workRoutes from "../modules/work/work.routes.js";
import agreementRoutes from "../modules/agreement/agreement.routes.js";
// new-module: imports (npm run new-module adds lines above this)

const router = Router();

router.get("/health", (req, res) => res.json({ success: true, message: "OK" }));

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/admin", adminRoutes);
router.use("/reviews", reviewRoutes);
router.use("/categories", categoryRoutes);
router.use("/locations", locationRoutes);
router.use("/cars", carRoutes);
router.use("/uploads", uploadRoutes);
router.use("/drivers", liveFor("drivers"), driverRoutes);
router.use("/documents", liveFor("documents"), documentRoutes);
router.use("/places", placeRoutes);
router.use("/bookings", liveFor("bookings"), bookingRoutes);
router.use("/stats", statsRoutes);
router.use("/messages", liveFor("messages"), messageRoutes);
router.use("/pages", servicePageRoutes);
router.use("/trips", liveFor("trips"), tripRoutes);
router.use("/weddings", liveFor("weddings"), weddingRoutes);
router.use("/notifications", notificationRoutes);
router.use("/help", liveFor("bookings"), helpRoutes);
router.use("/where", whereRoutes);
router.use("/work", liveFor("work"), liveFor("bookings"), workRoutes);
router.use("/agreements", liveFor("bookings"), agreementRoutes);
// new-module: routes (npm run new-module adds lines above this)

export default router;
