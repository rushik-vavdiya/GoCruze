import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { optionalAuth } from "../../middlewares/optionalAuth.middleware.js";
import { contactLimiter } from "../../middlewares/rateLimit.middleware.js";
import { ROLES } from "../../config/roles.js";
import { tripSchema, updateTripSchema, bookTripSchema, bookingStatusSchema } from "./trip.validation.js";
import * as service from "./trip.service.js";

const router = Router();
const adminOnly = [protect, allowRoles(ROLES.ADMIN)];

// Public: see trips and book seats
router.get("/", asyncHandler(async (req, res) => sendResponse(res, 200, "Trips", await service.listPublic())));
router.post("/:id/book", contactLimiter, validateId, optionalAuth, validate(bookTripSchema), asyncHandler(async (req, res) =>
  sendResponse(res, 201, "Trip booked", await service.book(req.params.id, req.body, req.user))));

// Admin: all trips, and all bookings (these paths come before /:id)
router.get("/admin/all", adminOnly, asyncHandler(async (req, res) => sendResponse(res, 200, "Trips", await service.listAdmin(req.query))));
router.get("/admin/stats", adminOnly, asyncHandler(async (req, res) => sendResponse(res, 200, "Trip numbers", await service.stats())));
router.get("/bookings", adminOnly, asyncHandler(async (req, res) => sendResponse(res, 200, "Trip bookings", await service.listBookings(req.query))));
router.patch("/bookings/:id", adminOnly, validateId, validate(bookingStatusSchema), asyncHandler(async (req, res) =>
  sendResponse(res, 200, "Booking updated", { booking: await service.setBookingStatus(req.params.id, req.body.status) })));
router.delete("/bookings/:id", adminOnly, validateId, asyncHandler(async (req, res) => {
  await service.removeBooking(req.params.id);
  sendResponse(res, 200, "Booking deleted");
}));

router.get("/:id", validateId, asyncHandler(async (req, res) => sendResponse(res, 200, "Trip", { trip: await service.getOne(req.params.id) })));
router.post("/", adminOnly, validate(tripSchema), asyncHandler(async (req, res) => sendResponse(res, 201, "Trip created", { trip: await service.create(req.body) })));
router.patch("/:id", adminOnly, validateId, validate(updateTripSchema), asyncHandler(async (req, res) => sendResponse(res, 200, "Trip updated", { trip: await service.update(req.params.id, req.body) })));
router.delete("/:id", adminOnly, validateId, asyncHandler(async (req, res) => {
  await service.remove(req.params.id);
  sendResponse(res, 200, "Trip deleted");
}));

export default router;
