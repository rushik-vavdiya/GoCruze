import mongoose from "mongoose";

const servicePageSchema = new mongoose.Schema(
  {
    key: { type: String, enum: ["helicopter", "convoy"], required: true, unique: true },
    content: { type: mongoose.Schema.Types.Mixed, required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, minimize: false }
);

export const ServicePage = mongoose.model("ServicePage", servicePageSchema);
