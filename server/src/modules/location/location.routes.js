import { Router } from "express";
import * as location from "./location.controller.js";
import { createLocationSchema, updateLocationSchema } from "./location.validation.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { ROLES } from "../../config/roles.js";

const router = Router();
const adminOnly = [protect, allowRoles(ROLES.ADMIN)];

router.get("/", location.list);
router.get("/:id", validateId, location.getOne);

router.post("/", adminOnly, validate(createLocationSchema), location.create);
router.patch("/:id", adminOnly, validateId, validate(updateLocationSchema), location.update);
router.delete("/:id", adminOnly, validateId, location.remove);

export default router;
