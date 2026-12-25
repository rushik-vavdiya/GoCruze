import mongoose from "mongoose";

const weddingSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["helicopter", "convoy"], required: true, index: true },
    package: { type: String, required: true, trim: true, maxlength: 120 },
    details: { type: String, default: "", trim: true, maxlength: 500 },
    count: { type: Number, required: true, min: 1, max: 50 },
    date: { type: Date, required: true, index: true },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    place: { type: String, required: true, trim: true, maxlength: 200 },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 200 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    note: { type: String, default: "", trim: true, maxlength: 2000 },
    shownPrice: { type: Number, default: 0, min: 0 },
    finalPrice: { type: Number, default: null, min: 0 },
    paid: { type: Number, default: 0, min: 0 },
    adminNote: { type: String, default: "", trim: true, maxlength: 2000 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending",
      index: true,
    },
  },
  { timestamps: true }
);

export const Wedding = mongoose.model("Wedding", weddingSchema);
