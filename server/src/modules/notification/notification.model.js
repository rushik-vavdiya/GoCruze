import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, default: "info", maxlength: 20 },
    title: { type: String, required: true, maxlength: 120 },
    text: { type: String, default: "", maxlength: 300 },
    link: { type: String, default: "/", maxlength: 200 },
    read: { type: Boolean, default: false },
    key: { type: String },
  },
  { timestamps: true }
);
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });
notificationSchema.index(
  { user: 1, key: 1 },
  { unique: true, partialFilterExpression: { key: { $type: "string" } } }
);

const pushDeviceSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    endpoint: { type: String, required: true, unique: true, maxlength: 1000 },
    keys: { p256dh: { type: String, required: true }, auth: { type: String, required: true } },
  },
  { timestamps: true }
);

export const Notification = mongoose.model("Notification", notificationSchema);
export const PushDevice = mongoose.model("PushDevice", pushDeviceSchema);
