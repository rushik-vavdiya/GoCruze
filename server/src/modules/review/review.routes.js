import { Router } from "express";
import * as review from "./review.controller.js";
import { createReviewSchema, updateReviewSchema } from "./review.validation.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { optionalAuth } from "../../middlewares/optionalAuth.middleware.js";
import { protect } from "../../middlewares/auth.middleware.js";

const router = Router();

router.get("/", optionalAuth, review.list);
router.get("/me", protect, review.getMine);
router.get("/:id", validateId, optionalAuth, review.getOne);

router.post("/", protect, validate(createReviewSchema), review.create);
router.patch("/:id", protect, validateId, validate(updateReviewSchema), review.update);
router.delete("/:id", protect, validateId, review.remove);

export default router;
