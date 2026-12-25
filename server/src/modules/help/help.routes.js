import { Router } from "express";
import { z } from "zod";
import * as help from "./help.service.js";
import { ROLES } from "../../config/roles.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";

const askSchema = z.object({
  kind: z.enum(["breakdown", "accident", "late", "other"], { error: "Choose what happened" }),
  text: z.string().trim().max(300).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});
const solveSchema = z.object({ answer: z.string().trim().max(300).optional() });

async function listOpen(req, res) {
  const items = await help.listOpen();
  sendResponse(res, 200, "Open calls for help", { items });
}

async function listForBooking(req, res) {
  const items = await help.ofBooking(req.user, req.params.id);
  sendResponse(res, 200, "Calls for help", {
    items,
  });
}

async function askForHelp(req, res) {
  const result = await help.ask(req.user, req.params.id, req.body);
  sendResponse(res, 201, "The office was told", {
    help: result,
  });
}

async function solveHelp(req, res) {
  await help.solve(req.params.id, req.body);
  sendResponse(res, 200, "Solved");
}

const router = Router();
router.use(protect);
router.get("/", allowRoles(ROLES.ADMIN), asyncHandler(listOpen));
router.get("/booking/:id", validateId, asyncHandler(listForBooking));
router.post("/booking/:id", validateId, validate(askSchema), asyncHandler(askForHelp));
router.patch(
  "/:id/solve",
  allowRoles(ROLES.ADMIN),
  validateId,
  validate(solveSchema),
  asyncHandler(solveHelp)
);
export default router;
