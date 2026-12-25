import { Router } from "express";
import * as car from "./car.controller.js";
import { createCarSchema, updateCarSchema } from "./car.validation.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { uploadManyImages } from "../upload/upload.middleware.js";
import { ROLES } from "../../config/roles.js";

const router = Router();
const adminOnly = [protect, allowRoles(ROLES.ADMIN)];

router.get("/", car.list);
router.get("/:id", validateId, car.getOne);

router.post("/", adminOnly, uploadManyImages, validate(createCarSchema), car.create);
router.patch(
  "/:id",
  adminOnly,
  validateId,
  uploadManyImages,
  validate(updateCarSchema),
  car.update
);
router.delete("/:id", adminOnly, validateId, car.remove);

export default router;
