import mongoose from "mongoose";

const imageSchema = new mongoose.Schema(
  { url: { type: String, required: true }, publicId: { type: String, default: "" } },
  { _id: false }
);

const tripSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    summary: { type: String, default: "", trim: true, maxlength: 300 },
    description: { type: String, default: "", trim: true, maxlength: 4000 },
    places: { type: [String], default: [] },
    banner: { type: imageSchema, default: undefined },
    images: { type: [imageSchema], default: [] },
    startDate: { type: Date, required: true },
    days: { type: Number, required: true, min: 1, max: 60 },
    maxMembers: { type: Number, required: true, min: 1, max: 1000 },
    bookedMembers: { type: Number, default: 0, min: 0 },
    pricePerMember: { type: Number, required: true, min: 0 },
    benefits: { type: [String], default: [] },
    rules: { type: [String], default: [] },
    status: { type: String, enum: ["open", "closed"], default: "open" },
  },
  { timestamps: true }
);

export const Trip = mongoose.model("Trip", tripSchema);
