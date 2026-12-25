import mongoose from "mongoose";

const helpSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    by: { type: String, enum: ["customer", "driver"], required: true },
    kind: { type: String, enum: ["breakdown", "accident", "late", "other"], required: true },
    text: { type: String, default: "", trim: true, maxlength: 300 },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    open: { type: Boolean, default: true },
    answer: { type: String, default: "", trim: true, maxlength: 300 },
    solvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
helpSchema.index({ bookingId: 1, createdAt: -1 });
helpSchema.index(
  { bookingId: 1, userId: 1 },
  { unique: true, partialFilterExpression: { open: true }, name: "one_open_help" }
);

export const Help = mongoose.model("Help", helpSchema);
