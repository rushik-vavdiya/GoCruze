import mongoose from "mongoose";

// Editable content of the Helicopter and Wedding convoy pages.
// One document per page (key). When no document exists the website shows its built-in defaults.
const servicePageSchema = new mongoose.Schema(
  {
    key: { type: String, enum: ["helicopter", "convoy"], required: true, unique: true },
    content: { type: mongoose.Schema.Types.Mixed, required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, minimize: false }
);

export const ServicePage = mongoose.model("ServicePage", servicePageSchema);
