import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    ownerType: {
      type: String,
      enum: ["user", "car", "driver"],
      required: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    kind: {
      type: String,
      enum: ["licence", "idProof", "insurance", "registration", "pollution", "other"],
      required: true,
    },
    file: {
      url: {
        type: String,
        required: true,
      },
      publicId: {
        type: String,
        default: "",
      },
    },
    reviewStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
    rejectReason: {
      type: String,
      default: "",
      trim: true,
    },
    expiresAt: {
      type: Date,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

documentSchema.index({ ownerType: 1, ownerId: 1 });
documentSchema.index({ reviewStatus: 1 });
documentSchema.index({ expiresAt: 1 });
documentSchema.index({ createdAt: -1 });
documentSchema.index({ uploadedBy: 1 });

export const Document = mongoose.model("Document", documentSchema);
