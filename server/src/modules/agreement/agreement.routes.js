import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { ApiError } from "../../utils/ApiError.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { protect, allowRoles } from "../../middlewares/auth.middleware.js";
import { ROLES } from "../../config/roles.js";
import { KINDS } from "./agreement.terms.js";
import * as service from "./agreement.service.js";

const name = z.string({ error: "Enter your name" }).trim().min(2, "Enter your name").max(80);
const signature = z
  .string({ error: "Add your signature" })
  .max(90000, "The signature picture is too large")
  .regex(/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/, "Add your signature");
const officeSchema = z.object({ name, signature });
const customerSchema = z.discriminatedUnion("method", [
  z.object({ method: z.literal("screen"), signature, name: name.optional() }),
  z.object({ method: z.literal("paper"), name: name.optional() }),
]);
const termsSchema = z.object({
  sections: z
    .array(
      z.object({
        heading: z.string().trim().min(1, "Every section needs a heading").max(120),
        points: z
          .array(z.string().trim().min(1).max(800))
          .min(1, "Every section needs at least one rule")
          .max(30),
      })
    )
    .min(1, "Add at least one section")
    .max(20),
});

async function getTerms(req, res) {
  const terms = await service.allTerms();
  send(res, { terms }, "Rental rules");
}

async function saveTerms(req, res) {
  const terms = await service.saveTerms(req.params.kind, req.body.sections, req.user._id);
  send(res, { terms }, "Rules saved");
}

async function listMine(req, res) {
  const data = await service.mine(req.user._id);
  send(res, data, "Your agreements");
}

async function listAll(req, res) {
  const data = await service.list(req.query);
  send(res, data, "Agreements");
}

async function getStats(req, res) {
  const data = await service.stats();
  send(res, data, "Agreement numbers");
}

async function getCompanySign(req, res) {
  const company = await service.companySign();
  send(res, { company }, "Company signature");
}

async function saveCompanySign(req, res) {
  const company = await service.saveCompanySign(req.user._id, req.body);
  send(res, { company }, "Company signature saved");
}

async function getForBooking(req, res) {
  const agreement = await service.getForBooking(req.user, req.params.id);
  send(res, { agreement });
}

async function officeSign(req, res) {
  const agreement = await service.officeSign(req.user, req.params.id, req.body);
  send(res, { agreement }, "Agreement signed by the office");
}

async function customerSign(req, res) {
  const agreement = await service.customerSign(req.user, req.params.id, req.body);
  send(res, { agreement }, "Customer signature saved");
}

const router = Router();
const admin = [protect, allowRoles(ROLES.ADMIN)];
function send(res, data, message = "Agreement") {
  return sendResponse(res, 200, message, data);
}
function kind(req, _res, next) {
  if (!KINDS.includes(req.params.kind)) {
    return next(new ApiError(404, "Unknown rental type"));
  }
  return next();
}

router.get("/terms", asyncHandler(getTerms));
router.put("/terms/:kind", admin, kind, validate(termsSchema), asyncHandler(saveTerms));

router.use(protect);
router.get("/mine", asyncHandler(listMine));
router.get("/", allowRoles(ROLES.ADMIN), asyncHandler(listAll));
router.get("/stats", allowRoles(ROLES.ADMIN), asyncHandler(getStats));
router.get("/company-signature", allowRoles(ROLES.ADMIN), asyncHandler(getCompanySign));
router.put(
  "/company-signature",
  allowRoles(ROLES.ADMIN),
  validate(officeSchema),
  asyncHandler(saveCompanySign)
);
router.get("/booking/:id", validateId, asyncHandler(getForBooking));
router.post(
  "/booking/:id/office-sign",
  allowRoles(ROLES.ADMIN),
  validateId,
  validate(officeSchema),
  asyncHandler(officeSign)
);
router.post(
  "/booking/:id/customer-sign",
  validateId,
  validate(customerSchema),
  asyncHandler(customerSign)
);

export default router;
