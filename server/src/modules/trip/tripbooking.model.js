import mongoose from "mongoose";

// One booking = one customer reserving a number of seats on a trip.
const tripBookingSchema = new mongoose.Schema(
  {
    trip: { type: mongoose.Schema.Types.ObjectId, ref: "Trip", required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // set when the customer was logged in
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 200 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    members: { type: Number, required: true, min: 1 },
    total: { type: Number, required: true, min: 0 },
    note: { type: String, default: "", trim: true, maxlength: 1000 },
    status: { type: String, enum: ["pending", "confirmed", "cancelled"], default: "pending", index: true },
  },
  { timestamps: true }
);

export const TripBooking = mongoose.model("TripBooking", tripBookingSchema);
