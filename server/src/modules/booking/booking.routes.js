import { Router } from "express";
import * as booking from "./booking.controller.js";
import {
  handOverSchema,
  papersCheckSchema,
  takeBackSchema,
  startCheckSchema,
  carAnswerSchema,
  createBookingSchema,
  bookingStatusSchema,
  bookingDriverSchema,
  driverRatingSchema,
  finishAnswerSchema,
  fuelSchema,
  fuelAnswerSchema,
  proofCheckSchema,
  photoSchema,
  meterProofSchema,
  startTripSchema,
  endTripSchema,
  paymentSchema,
  returnSchema,
} from "./booking.validation.js";
import {
  uploadDocumentFile,
  uploadPapers,
  uploadSingleImage,
} from "../upload/upload.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { ROLES } from "../../config/roles.js";

const router = Router();

router.get("/car/:id/booked", validateId, booking.bookedDates);

router.post("/", protect, uploadPapers, validate(createBookingSchema), booking.create);
router.get("/me", protect, booking.listMine);
router.patch("/:id/cancel", protect, validateId, booking.cancel);
router.patch(
  "/:id/finish-answer",
  protect,
  validateId,
  validate(finishAnswerSchema),
  booking.answerFinish
);
router.patch(
  "/:id/driver-rating",
  protect,
  validateId,
  validate(driverRatingSchema),
  booking.rateDriver
);

router.patch(
  "/:id/start-check",
  protect,
  allowRoles(ROLES.ADMIN),
  validateId,
  validate(startCheckSchema),
  booking.checkStart
);
router.patch("/:id/car-answer", protect, validateId, validate(carAnswerSchema), booking.answerCar);
router.patch("/:id/complete", protect, allowRoles(ROLES.ADMIN), validateId, booking.completeRide);

router.patch(
  "/:id/papers",
  protect,
  allowRoles(ROLES.ADMIN),
  validateId,
  validate(papersCheckSchema),
  booking.checkPapers
);
router.post("/:id/papers/:kind", protect, validateId, uploadDocumentFile, booking.sendPaper);
router.post(
  "/:id/hand-over",
  protect,
  validateId,
  uploadSingleImage,
  validate(handOverSchema),
  booking.handOver
);
router.patch("/:id/bring-back", protect, validateId, booking.bringBack);
router.post(
  "/:id/take-back",
  protect,
  allowRoles(ROLES.ADMIN),
  validateId,
  uploadSingleImage,
  validate(takeBackSchema),
  booking.takeBack
);

router.post(
  "/:id/meter",
  protect,
  validateId,
  uploadSingleImage,
  validate(meterProofSchema),
  booking.addMeter
);
router.post(
  "/:id/fuel",
  protect,
  validateId,
  uploadSingleImage,
  validate(fuelSchema),
  booking.addFuel
);
router.delete("/:id/fuel/:fuelId", protect, validateId, booking.removeFuel);
router.patch(
  "/:id/fuel/:fuelId",
  protect,
  allowRoles(ROLES.ADMIN),
  validateId,
  validate(fuelAnswerSchema),
  booking.answerFuel
);

router.patch(
  "/:id/photo",
  protect,
  allowRoles(ROLES.ADMIN),
  validateId,
  validate(photoSchema),
  booking.askPhoto
);
router.post(
  "/:id/photo",
  protect,
  validateId,
  uploadSingleImage,
  validate(photoSchema),
  booking.newPhoto
);
router.patch(
  "/:id/proof-check",
  protect,
  allowRoles(ROLES.ADMIN),
  validateId,
  validate(proofCheckSchema),
  booking.confirmMatch
);
router.get("/", protect, allowRoles(ROLES.ADMIN), booking.listAll);
router.get("/:id", protect, allowRoles(ROLES.ADMIN), validateId, booking.getOne);
router.patch(
  "/:id/status",
  protect,
  allowRoles(ROLES.ADMIN),
  validateId,
  validate(bookingStatusSchema),
  booking.changeStatus
);

router.get("/:id/drivers", protect, allowRoles(ROLES.ADMIN), validateId, booking.listDrivers);
router.patch(
  "/:id/driver",
  protect,
  allowRoles(ROLES.ADMIN),
  validateId,
  validate(bookingDriverSchema),
  booking.changeDriver
);

router.patch(
  "/:id/return",
  protect,
  allowRoles(ROLES.ADMIN),
  validateId,
  validate(returnSchema),
  booking.returnCar
);

router.post(
  "/:id/payments",
  protect,
  allowRoles(ROLES.ADMIN),
  validateId,
  validate(paymentSchema),
  booking.addPayment
);
router.delete(
  "/:id/payments/:paymentId",
  protect,
  allowRoles(ROLES.ADMIN),
  validateId,
  booking.removePayment
);

router.patch(
  "/:id/start-trip",
  protect,
  allowRoles(ROLES.ADMIN),
  validateId,
  uploadSingleImage,
  validate(startTripSchema),
  booking.startTrip
);
router.patch(
  "/:id/end-trip",
  protect,
  allowRoles(ROLES.ADMIN),
  validateId,
  uploadSingleImage,
  validate(endTripSchema),
  booking.endTrip
);

export default router;
