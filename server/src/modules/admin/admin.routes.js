import { Router } from "express";
import { z } from "zod";
import * as admin from "./admin.controller.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { ROLES, ROLE_LIST } from "../../config/roles.js";

const router = Router();

router.use(protect, allowRoles(ROLES.ADMIN));

router.get("/stats", admin.getStats);
router.get("/dashboard", admin.getDashboard);
router.get("/waiting", admin.getWaiting);
router.get("/users", admin.listUsers);
router.patch("/users/:id/role", validate(z.object({ role: z.enum(ROLE_LIST) })), admin.updateRole);
router.patch(
  "/users/:id/status",
  validate(z.object({ isActive: z.boolean() })),
  admin.updateStatus
);

export default router;
