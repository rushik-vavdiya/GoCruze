import mongoose from "mongoose";

const whereSchema = new mongoose.Schema({
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
  who: { type: String, enum: ["customer", "driver"], required: true },
  lat: { type: Number, default: null },
  lng: { type: Number, default: null },
  accuracy: { type: Number, default: null },
  hereAt: { type: Date, default: null },
  at: { type: Date, default: Date.now },
});
whereSchema.index({ bookingId: 1, who: 1 }, { unique: true });
whereSchema.index({ at: 1 }, { expireAfterSeconds: 6 * 3600 });

export const Where = mongoose.model("Where", whereSchema, "wheres");
