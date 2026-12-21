import { Router } from "express";
import * as upload from "./upload.controller.js";
import { uploadSingleImage, uploadManyImages } from "./upload.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { ROLES } from "../../config/roles.js";

const router = Router();

router.use(protect, allowRoles(ROLES.ADMIN));

router.post("/", uploadSingleImage, upload.uploadImage);
router.post("/multiple", uploadManyImages, upload.uploadImages);

export default router;
