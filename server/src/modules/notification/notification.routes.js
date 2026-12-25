import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { validateId } from "../../middlewares/validateId.middleware.js";
import { allowRoles, protect } from "../../middlewares/auth.middleware.js";
import { ROLES } from "../../config/roles.js";
import { env } from "../../config/env.js";
import { pushReady } from "./notification.push.js";
import * as service from "./notification.service.js";

const pushHosts =
  /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com|([a-z0-9-]+\.)*push\.apple\.com)$/;
function isPushAddress(value) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.port && !u.username && pushHosts.test(u.hostname);
  } catch {
    return false;
  }
}
const endpoint = z
  .string()
  .max(1000)
  .refine(isPushAddress, "This browser cannot get notifications");
function base64(max) {
  return z
    .string()
    .regex(/^[\w-]+=*$/)
    .max(max);
}
const deviceSchema = z.object({
  endpoint,
  keys: z.object({ p256dh: base64(120), auth: base64(40) }),
});

async function listNotifications(req, res) {
  const data = await service.list(req.user._id);

  let pushKey = null;
  if (pushReady) {
    pushKey = env.VAPID_PUBLIC_KEY;
  }

  sendResponse(res, 200, "Notifications", { ...data, pushKey });
}

async function readAll(req, res) {
  await service.readAll(req.user._id);
  sendResponse(res, 200, "All read");
}

async function readOne(req, res) {
  await service.readOne(req.user._id, req.params.id);
  sendResponse(res, 200, "Read");
}

async function saveDevice(req, res) {
  await service.saveDevice(req.user._id, req.body);
  sendResponse(res, 201, "Notifications are on");
}

async function removeDevice(req, res) {
  await service.removeDevice(req.user._id, req.body.endpoint);
  sendResponse(res, 200, "Notifications are off");
}

async function sendNotification(req, res) {
  const data = await service.sendFromAdmin(req.body);
  sendResponse(res, 201, "Notification sent", data);
}

const router = Router();
router.use(protect);

router.get("/", asyncHandler(listNotifications));
router.patch("/read", asyncHandler(readAll));
router.patch("/:id/read", validateId, asyncHandler(readOne));
router.post("/devices", validate(deviceSchema), asyncHandler(saveDevice));
router.delete("/devices", validate(z.object({ endpoint })), asyncHandler(removeDevice));

const sendSchema = z
  .object({
    to: z.enum(["all", "customers", "drivers", "one"]),
    email: z.string().trim().toLowerCase().max(200).optional(),
    title: z.string().trim().min(3, "Write a title").max(80),
    text: z.string().trim().min(3, "Write the message").max(200),
    link: z
      .string()
      .regex(/^\/(?![/\\])[\w\-/?=&]*$/, "Choose a page")
      .max(200)
      .default("/"),
  })
  .refine((d) => d.to !== "one" || /^\S+@\S+\.\S+$/.test(d.email || ""), {
    path: ["email"],
    message: "Enter the email of the account",
  });
router.post("/send", allowRoles(ROLES.ADMIN), validate(sendSchema), asyncHandler(sendNotification));

export default router;
