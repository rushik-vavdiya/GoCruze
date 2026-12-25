import mongoose from "mongoose";

const replySchema = new mongoose.Schema(
  {
    subject: { type: String, trim: true, maxlength: 200 },
    body: { type: String, required: true, trim: true, maxlength: 5000 },
    sentBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    fromCustomer: { type: Boolean, default: false },
    sentAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const messageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 200 },
    phone: { type: String, trim: true, maxlength: 20, default: "" },
    topic: { type: String, trim: true, maxlength: 60, default: "Something else" },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
    status: { type: String, enum: ["new", "read", "replied"], default: "new" },
    replies: { type: [replySchema], default: [] },
    lastAt: { type: Date },
    seen: { type: Boolean, default: true },
  },
  { timestamps: true }
);

messageSchema.index({ status: 1, createdAt: -1 });
messageSchema.index({ user: 1 });
messageSchema.index({ email: 1 });

export const Message = mongoose.model("Message", messageSchema);
