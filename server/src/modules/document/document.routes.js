import { Router } from "express";
import * as document from "./document.controller.js";
import { createDocumentSchema, rejectDocumentSchema } from "./document.validation.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { uploadDocumentFile } from "../upload/upload.middleware.js";
import { ROLES } from "../../config/roles.js";

const router = Router();
const adminOnly = [protect, allowRoles(ROLES.ADMIN)];

router.post(
  "/",
  protect,
  uploadDocumentFile,
  validate(createDocumentSchema),
  document.createDocument
);
router.get("/my", protect, document.getMyDocuments);
router.get("/", adminOnly, document.getDocuments);
router.get("/:id", protect, validateId, document.getDocument);
router.patch("/:id/verify", adminOnly, validateId, document.verifyDocument);
router.patch(
  "/:id/reject",
  adminOnly,
  validateId,
  validate(rejectDocumentSchema),
  document.rejectDocument
);
router.delete("/:id", protect, validateId, document.deleteDocument);

export default router;
