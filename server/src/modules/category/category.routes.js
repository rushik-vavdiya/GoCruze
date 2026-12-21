import { Router } from "express";
import * as category from "./category.controller.js";
import { createCategorySchema, updateCategorySchema } from "./category.validation.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { uploadSingleImage } from "../upload/upload.middleware.js";
import { ROLES } from "../../config/roles.js";

const router = Router();
const adminOnly = [protect, allowRoles(ROLES.ADMIN)];

router.get("/", category.list);
router.get("/:id", validateId, category.getOne);

// The category image is sent in the "image" field
router.post("/", adminOnly, uploadSingleImage, validate(createCategorySchema), category.create);
router.patch("/:id", adminOnly, validateId, uploadSingleImage, validate(updateCategorySchema), category.update);
router.delete("/:id", adminOnly, validateId, category.remove);

export default router;
