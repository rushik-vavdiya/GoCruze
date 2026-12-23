import mongoose from "mongoose";

const imageSchema = new mongoose.Schema({ url: { type: String, required: true }, publicId: { type: String, default: "" } }, { _id: false });

// A group trip that customers can book seats on. Prices are in rupees.
const tripSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    summary: { type: String, default: "", trim: true, maxlength: 300 },
    description: { type: String, default: "", trim: true, maxlength: 4000 },
    places: { type: [String], default: [] }, // places included in the trip
    banner: { type: imageSchema, default: undefined }, // big photo at the top of the trip page (not repeated in the gallery)
    images: { type: [imageSchema], default: [] }, // gallery photos
    startDate: { type: Date, required: true },
    days: { type: Number, required: true, min: 1, max: 60 }, // how many days the trip lasts
    maxMembers: { type: Number, required: true, min: 1, max: 1000 }, // trip closes when this many have booked
    bookedMembers: { type: Number, default: 0, min: 0 },
    pricePerMember: { type: Number, required: true, min: 0 },
    benefits: { type: [String], default: [] },
    rules: { type: [String], default: [] },
    status: { type: String, enum: ["open", "closed"], default: "open" }, // admin can close a trip by hand
  },
  { timestamps: true }
);

export const Trip = mongoose.model("Trip", tripSchema);
