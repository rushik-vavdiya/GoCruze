import { Router } from "express";
import * as work from "./work.controller.js";
import {
  carCheckSchema,
  startPhotoSchema,
  clockInSchema,
  clockOutSchema,
  finishSchema,
  fixShiftSchema,
  paySchema,
  salarySchema,
} from "./work.validation.js";
import { uploadSingleImage } from "../upload/upload.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { ROLES } from "../../config/roles.js";

const router = Router();
const driver = [protect, allowRoles(ROLES.DRIVER)];
const admin = [protect, allowRoles(ROLES.ADMIN)];

router.get("/me", driver, work.myDay);
router.get("/me/report", driver, work.myReport);
router.post(
  "/me/start-photo",
  driver,
  uploadSingleImage,
  validate(startPhotoSchema),
  work.startPhoto
);
router.post("/me/clock-in", driver, uploadSingleImage, validate(clockInSchema), work.clockIn);
router.post("/me/break", driver, work.startBreak);
router.post("/me/resume", driver, work.endBreak);
router.post("/me/clock-out", driver, uploadSingleImage, validate(clockOutSchema), work.clockOut);
router.post("/me/finish", driver, validate(finishSchema), work.finishTrip);
router.post("/me/car-check", driver, validate(carCheckSchema), work.checkCar);

router.get("/drivers", admin, work.listWork);
router.get("/drivers/:id", admin, validateId, work.driverReport);
router.patch("/drivers/:id/pay", admin, validateId, validate(paySchema), work.changePay);
router.post("/drivers/:id/salary", admin, validateId, validate(salarySchema), work.addSalary);
router.delete("/salary/:id", admin, validateId, work.removeSalary);
router.patch("/shifts/:id", admin, validateId, validate(fixShiftSchema), work.fixShift);

export default router;
