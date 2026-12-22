import { Router } from "express";
import * as message from "./message.controller.js";
import { createMessageSchema, replyMessageSchema, updateMessageSchema } from "./message.validation.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { contactLimiter } from "../../middlewares/rateLimit.middleware.js";
import { ROLES } from "../../config/roles.js";

const router = Router();

// Anyone can send a message from the Contact page
router.post("/", contactLimiter, validate(createMessageSchema), message.create);

// Everything below is admin only
router.use(protect, allowRoles(ROLES.ADMIN));
router.get("/", message.list);
router.get("/stats", message.stats);
router.get("/:id", validateId, message.getOne);
router.patch("/:id", validateId, validate(updateMessageSchema), message.setStatus);
router.post("/:id/reply", validateId, validate(replyMessageSchema), message.reply);
router.delete("/:id", validateId, message.remove);

export default router;
