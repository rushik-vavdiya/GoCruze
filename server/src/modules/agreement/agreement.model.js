import mongoose from "mongoose";

const sectionSchema = new mongoose.Schema(
  {
    heading: { type: String, required: true, trim: true, maxlength: 120 },
    points: { type: [String], default: [] },
  },
  { _id: false }
);

const termsSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["self", "driver"], required: true, unique: true },
    version: { type: Number, required: true, default: 1 },
    sections: { type: [sectionSchema], default: [] },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

function signer() {
  return {
    name: { type: String, default: "", trim: true, maxlength: 80 },
    signature: { type: String, default: "" },
    signedAt: { type: Date, default: null },
  };
}

const agreementSchema = new mongoose.Schema(
  {
    number: { type: String, required: true, unique: true },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      unique: true,
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: ["self", "driver"], required: true },
    termsVersion: { type: Number, required: true },
    sections: { type: [sectionSchema], default: [] },
    acceptedAt: { type: Date, default: null },
    office: signer(),
    customer: {
      ...signer(),
      method: { type: String, enum: ["screen", "paper", null], default: null },
    },
    details: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

const signerSchema = new mongoose.Schema(
  {
    key: { type: String, enum: ["company"], required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    signature: { type: String, required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export const Terms = mongoose.model("AgreementTerms", termsSchema);
export const Signer = mongoose.model("AgreementSigner", signerSchema);
export const Agreement = mongoose.model("Agreement", agreementSchema);
