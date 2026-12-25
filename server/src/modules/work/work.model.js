import mongoose from "mongoose";

function ref(name, extra) {
  return {
    type: mongoose.Schema.Types.ObjectId,
    ref: name,
    required: true,
    ...extra,
  };
}

const shiftSchema = new mongoose.Schema(
  {
    driverId: ref("Driver"),
    bookingId: ref("Booking"),
    date: { type: Date, required: true },
    startAt: { type: Date, required: true },
    endAt: { type: Date, default: null },
    breaks: [
      { _id: false, startAt: { type: Date, required: true }, endAt: { type: Date, default: null } },
    ],
    startKm: { type: Number, required: true, min: 0 },
    endKm: { type: Number, default: null, min: 0 },
    payType: { type: String, enum: ["perKm", "perDay"], required: true },
    ratePaise: { type: Number, required: true, min: 0 },
    open: { type: Boolean, default: true },
    fixedByAdmin: { type: Boolean, default: false },
  },
  { timestamps: true, optimisticConcurrency: true }
);
shiftSchema.index({ driverId: 1, date: -1 });
shiftSchema.index({ bookingId: 1 });
shiftSchema.index(
  { driverId: 1 },
  { unique: true, partialFilterExpression: { open: true }, name: "one_open_shift" }
);

const salarySchema = new mongoose.Schema(
  {
    driverId: ref("Driver", { index: true }),
    amountPaise: { type: Number, required: true, min: 1 },
    method: { type: String, enum: ["cash", "online"], required: true },
    note: { type: String, default: "", trim: true, maxlength: 200 },
    paidAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Shift = mongoose.model("Shift", shiftSchema);
export const Salary = mongoose.model("Salary", salarySchema);
