import mongoose from "mongoose";

const driverSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    licenceNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    licenceExpiry: {
      type: Date,
      required: true,
    },
    locationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Location",
      required: true,
    },
    documentIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Document",
      },
    ],
    experienceYears: {
      type: Number,
      default: 0,
      min: 0,
    },
    verification: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
    rejectReason: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: ["active", "unavailable", "retired"],
      default: "active",
    },
    payType: { type: String, enum: ["perKm", "perDay"], default: "perKm" },
    payPerKmPaise: { type: Number, default: 300, min: 0 },
    payPerDayPaise: { type: Number, default: 0, min: 0 },
    calendarRevision: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

driverSchema.index({ locationId: 1, status: 1 });
driverSchema.index({ verification: 1 });

export const Driver = mongoose.model("Driver", driverSchema);
