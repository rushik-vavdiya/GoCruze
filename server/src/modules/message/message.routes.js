import { Router } from "express";
import * as message from "./message.controller.js";
import {
  answerMessageSchema,
  createMessageSchema,
  replyMessageSchema,
  updateMessageSchema,
} from "./message.validation.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { optionalAuth } from "../../middlewares/optionalAuth.middleware.js";
import { contactLimiter, messageLimiter } from "../../middlewares/rateLimit.middleware.js";
import { ROLES } from "../../config/roles.js";

const router = Router();

router.post("/", contactLimiter, optionalAuth, validate(createMessageSchema), message.create);

router.get("/mine", protect, message.listMine);
router.get("/mine/:id", protect, validateId, message.openMine);
router.post(
  "/mine/:id/answer",
  protect,
  messageLimiter,
  validateId,
  validate(answerMessageSchema),
  message.answer
);

router.use(protect, allowRoles(ROLES.ADMIN));
router.get("/", message.list);
router.get("/stats", message.stats);
router.get("/:id", validateId, message.getOne);
router.patch("/:id", validateId, validate(updateMessageSchema), message.setStatus);
router.post("/:id/reply", validateId, validate(replyMessageSchema), message.reply);
router.delete("/:id", validateId, message.remove);

export default router;
