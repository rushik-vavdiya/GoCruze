import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { ROLES } from "../../config/roles.js";
import * as service from "./servicepage.service.js";

const router = Router();
const adminOnly = [protect, allowRoles(ROLES.ADMIN)];

// Public: the website reads the page content here
router.get("/:key", asyncHandler(async (req, res) => sendResponse(res, 200, "Page content", await service.get(req.params.key))));

// Admin: change or reset the content
router.put("/:key", adminOnly, asyncHandler(async (req, res) => sendResponse(res, 200, "Page saved", await service.save(req.params.key, req.body, req.user._id))));
router.delete("/:key", adminOnly, asyncHandler(async (req, res) => {
  await service.reset(req.params.key);
  sendResponse(res, 200, "Page reset to defaults");
}));

export default router;
