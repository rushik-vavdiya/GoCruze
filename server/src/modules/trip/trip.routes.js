import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { optionalAuth } from "../../middlewares/optionalAuth.middleware.js";
import { contactLimiter } from "../../middlewares/rateLimit.middleware.js";
import { ROLES } from "../../config/roles.js";
import {
  tripSchema,
  updateTripSchema,
  bookTripSchema,
  bookingStatusSchema,
} from "./trip.validation.js";
import * as service from "./trip.service.js";

async function listTrips(req, res) {
  const data = await service.listPublic();
  sendResponse(res, 200, "Trips", data);
}

async function bookTrip(req, res) {
  const data = await service.book(req.params.id, req.body, req.user);
  sendResponse(res, 201, "Trip booked", data);
}

async function listAllTrips(req, res) {
  const data = await service.listAdmin(req.query);
  sendResponse(res, 200, "Trips", data);
}

async function getStats(req, res) {
  const data = await service.stats();
  sendResponse(res, 200, "Trip numbers", data);
}

async function listBookings(req, res) {
  const data = await service.listBookings(req.query);
  sendResponse(res, 200, "Trip bookings", data);
}

async function setBookingStatus(req, res) {
  const booking = await service.setBookingStatus(req.params.id, req.body.status);
  sendResponse(res, 200, "Booking updated", {
    booking,
  });
}

async function deleteBooking(req, res) {
  await service.removeBooking(req.params.id);
  sendResponse(res, 200, "Booking deleted");
}

async function getTrip(req, res) {
  const trip = await service.getOne(req.params.id);
  sendResponse(res, 200, "Trip", { trip });
}

async function createTrip(req, res) {
  const trip = await service.create(req.body);
  sendResponse(res, 201, "Trip created", { trip });
}

async function updateTrip(req, res) {
  const trip = await service.update(req.params.id, req.body);
  sendResponse(res, 200, "Trip updated", { trip });
}

async function deleteTrip(req, res) {
  await service.remove(req.params.id);
  sendResponse(res, 200, "Trip deleted");
}

const router = Router();
const adminOnly = [protect, allowRoles(ROLES.ADMIN)];

router.get("/", asyncHandler(listTrips));
router.post(
  "/:id/book",
  contactLimiter,
  validateId,
  optionalAuth,
  validate(bookTripSchema),
  asyncHandler(bookTrip)
);

router.get("/admin/all", adminOnly, asyncHandler(listAllTrips));
router.get("/admin/stats", adminOnly, asyncHandler(getStats));
router.get("/bookings", adminOnly, asyncHandler(listBookings));
router.patch(
  "/bookings/:id",
  adminOnly,
  validateId,
  validate(bookingStatusSchema),
  asyncHandler(setBookingStatus)
);
router.delete("/bookings/:id", adminOnly, validateId, asyncHandler(deleteBooking));

router.get("/:id", validateId, asyncHandler(getTrip));
router.post("/", adminOnly, validate(tripSchema), asyncHandler(createTrip));
router.patch("/:id", adminOnly, validateId, validate(updateTripSchema), asyncHandler(updateTrip));
router.delete("/:id", adminOnly, validateId, asyncHandler(deleteTrip));

export default router;
