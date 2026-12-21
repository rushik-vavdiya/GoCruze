import { Router } from "express";
import * as booking from "./booking.controller.js";
import { createBookingSchema, bookingStatusSchema, startTripSchema, endTripSchema } from "./booking.validation.js";
import { uploadSingleImage } from "../upload/upload.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { ROLES } from "../../config/roles.js";

const router = Router();

// Public: which dates of a car are already taken
router.get("/car/:id/booked", validateId, booking.bookedDates);

router.post("/", protect, validate(createBookingSchema), booking.create);
router.get("/me", protect, booking.listMine);
router.patch("/:id/cancel", protect, validateId, booking.cancel);

router.get("/", protect, allowRoles(ROLES.ADMIN), booking.listAll);
router.patch("/:id/status", protect, allowRoles(ROLES.ADMIN), validateId, validate(bookingStatusSchema), booking.changeStatus);

// Admin records the meter for per-km trips. The photo is sent in the "image" field.
router.patch("/:id/start-trip", protect, allowRoles(ROLES.ADMIN), validateId, uploadSingleImage, validate(startTripSchema), booking.startTrip);
router.patch("/:id/end-trip", protect, allowRoles(ROLES.ADMIN), validateId, uploadSingleImage, validate(endTripSchema), booking.endTrip);

export default router;
