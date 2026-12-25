import fs from "node:fs";
import * as webpush from "web-push";

const file = new URL("../.env", import.meta.url);
const text = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
if (/^VAPID_(PUBLIC|PRIVATE)_KEY=./m.test(text)) {
  console.log("server/.env already has the push keys. Nothing was changed.");
} else {
  const keys = webpush.generateVAPIDKeys();
  fs.appendFileSync(
    file,
    `${text && !text.endsWith("\n") ? "\n" : ""}\n# ---- Push notifications (npm run push-keys) ----\nVAPID_PUBLIC_KEY=${keys.publicKey}\nVAPID_PRIVATE_KEY=${keys.privateKey}\n`
  );
  console.log(
    "Added VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY to server/.env. Copy both to your live server too, then restart."
  );
}
