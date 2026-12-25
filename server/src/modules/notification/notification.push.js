import * as webpush from "web-push";
import { env } from "../../config/env.js";
import { PushDevice } from "./notification.model.js";

function setUpPush() {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    console.log("Push notifications are off: run `npm run push-keys` to turn them on.");
    return false;
  }
  try {
    webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
    return true;
  } catch (error) {
    console.error("Push notifications are off, the VAPID keys are wrong:", error.message);
    return false;
  }
}

export const pushReady = setUpPush();

export async function pushTo(userIds, { title, text, link, type, id }) {
  if (!pushReady || !userIds.length) {
    return;
  }
  const devices = await PushDevice.find({ user: { $in: userIds } }).lean();
  await Promise.all(
    devices.map(async (device) => {
      try {
        const body = JSON.stringify({ title, text, link, type, id });
        await webpush.sendNotification({ endpoint: device.endpoint, keys: device.keys }, body, {
          TTL: 24 * 60 * 60,
          urgency: "high",
          timeout: 10000,
        });
      } catch (error) {
        if ([404, 410].includes(error.statusCode)) {
          await PushDevice.deleteOne({ _id: device._id });
        } else {
          console.error("Push failed:", error.statusCode || error.message);
        }
      }
    })
  );
}
