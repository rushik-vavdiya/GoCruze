import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { optionalAuth } from "../../middlewares/optionalAuth.middleware.js";
import { contactLimiter } from "../../middlewares/rateLimit.middleware.js";
import { ROLES } from "../../config/roles.js";
import { createWeddingSchema, updateWeddingSchema } from "./wedding.validation.js";
import * as service from "./wedding.service.js";

async function createBooking(req, res) {
  const data = await service.create(req.body, req.user);
  sendResponse(res, 201, "Booking request sent", data);
}

async function listBookings(req, res) {
  const data = await service.list(req.query);
  sendResponse(res, 200, "Wedding bookings", data);
}

async function getStats(req, res) {
  const data = await service.stats();
  sendResponse(res, 200, "Wedding numbers", data);
}

async function getBooking(req, res) {
  const booking = await service.getOne(req.params.id);
  sendResponse(res, 200, "Wedding booking", { booking });
}

async function updateBooking(req, res) {
  const booking = await service.update(req.params.id, req.body);
  sendResponse(res, 200, "Booking updated", {
    booking,
  });
}

async function deleteBooking(req, res) {
  await service.remove(req.params.id);
  sendResponse(res, 200, "Booking deleted");
}

const router = Router();

router.post(
  "/",
  contactLimiter,
  optionalAuth,
  validate(createWeddingSchema),
  asyncHandler(createBooking)
);

router.use(protect, allowRoles(ROLES.ADMIN));
router.get("/", asyncHandler(listBookings));
router.get("/stats", asyncHandler(getStats));
router.get("/:id", validateId, asyncHandler(getBooking));
router.patch("/:id", validateId, validate(updateWeddingSchema), asyncHandler(updateBooking));
router.delete("/:id", validateId, asyncHandler(deleteBooking));

export default router;
