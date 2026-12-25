import { Router } from "express";
import * as driver from "./driver.controller.js";
import { applyDriverSchema, driverStatusSchema, rejectDriverSchema } from "./driver.validation.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { uploadDocumentFile } from "../upload/upload.middleware.js";
import { ROLES } from "../../config/roles.js";

const router = Router();
const userOrDriver = [protect, allowRoles(ROLES.USER, ROLES.DRIVER)];
const adminOnly = [protect, allowRoles(ROLES.ADMIN)];

router.post("/apply", userOrDriver, uploadDocumentFile, validate(applyDriverSchema), driver.apply);
router.get("/me", userOrDriver, driver.getMyApplication);

router.get("/", adminOnly, driver.getDrivers);
router.get("/:id", adminOnly, validateId, driver.getDriver);
router.patch(
  "/:id/status",
  adminOnly,
  validateId,
  validate(driverStatusSchema),
  driver.changeStatus
);
router.patch("/:id/approve", adminOnly, validateId, driver.approve);
router.patch("/:id/reject", adminOnly, validateId, validate(rejectDriverSchema), driver.reject);

export default router;
