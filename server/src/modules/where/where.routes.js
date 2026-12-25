import { Router } from "express";
import { z } from "zod";
import * as where from "./where.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { protect } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";

const place = z.object({
  lat: z.number({ error: "Location is missing" }).min(-90).max(90),
  lng: z.number({ error: "Location is missing" }).min(-180).max(180),
  accuracy: z.number().min(0).max(1000000).optional(),
});
function answer(work) {
  return asyncHandler(async (req, res) => {
    res.set("Cache-Control", "no-store");
    const data = await work(req.user, req.params.id, req.body);
    sendResponse(res, 200, "Location", data);
  });
}

const router = Router();
router.use(protect);
router.get("/:id", validateId, answer(where.look));
router.put("/:id", validateId, validate(place), answer(where.share));
router.delete("/:id", validateId, answer(where.stop));
router.patch(
  "/:id/plan",
  validateId,
  validate(z.object({ on: z.boolean({ error: "Choose yes or no" }) })),
  answer(where.plan)
);
router.post("/:id/here", validateId, answer(where.here));
export default router;
