import mongoose from "mongoose";

function paper() {
  return new mongoose.Schema(
    {
      image: { url: { type: String, required: true }, publicId: { type: String, default: "" } },
      state: { type: String, enum: ["pending", "ok", "refused"], default: "pending" },
      note: { type: String, default: "", trim: true, maxlength: 200 },
      at: { type: Date, default: Date.now },
    },
    { _id: false }
  );
}

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    carId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Car",
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    days: {
      type: Number,
      required: true,
      min: 1,
    },
    drivingOption: {
      type: String,
      enum: ["self", "driver"],
      required: true,
    },
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Driver",
      default: null,
    },
    driverChosenAt: { type: Date, default: null },
    driverRating: {
      stars: { type: Number, min: 1, max: 5 },
      comment: { type: String, trim: true, maxlength: 500 },
      at: { type: Date },
    },
    papers: {
      type: new mongoose.Schema({ licence: paper(), idProof: paper() }, { _id: false }),
      default: undefined,
    },
    papersOkAt: { type: Date, default: null },
    deliverId: { type: mongoose.Schema.Types.ObjectId, ref: "Driver", default: null },
    backAt: { type: Date, default: null },
    pricingType: {
      type: String,
      enum: ["daily", "perKm"],
      required: true,
    },
    ratePaise: {
      type: Number,
      required: true,
    },
    estimatedPaise: {
      type: Number,
      required: true,
    },
    pickupTime: { type: String, default: "10:00" },
    pickupAddress: { type: String, default: "", trim: true, maxlength: 200 },
    shareLocation: { type: Boolean, default: false },
    note: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ["confirmed", "cancelled", "completed"],
      default: "confirmed",
    },

    estimatedKm: { type: Number, default: 0, min: 0 },
    minimumBlockPaise: { type: Number, default: 0, min: 0 },
    allowancePaise: { type: Number, default: 0, min: 0 },
    startOdometer: { type: Number, default: null, min: 0 },
    endOdometer: { type: Number, default: null, min: 0 },
    actualKm: { type: Number, default: null, min: 0 },
    finalPaise: { type: Number, default: null, min: 0 },
    startMeterImage: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },
    endMeterImage: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },
    tripStartedAt: { type: Date, default: null },
    tripEndedAt: { type: Date, default: null },
    startedByDriver: { type: Boolean, default: false },
    finishedByDriver: { type: Boolean, default: false },
    finishAskedAt: { type: Date, default: null },
    finishByCustomer: { type: String, enum: ["yes", "no", null], default: null },
    finishByAdmin: { type: String, enum: ["yes", "no", null], default: null },
    finishNote: { type: String, default: "", trim: true, maxlength: 300 },
    startOkAt: { type: Date, default: null },
    startNote: { type: String, default: "", trim: true, maxlength: 200 },
    startNoteFor: { type: [String], default: undefined },
    agreedAt: { type: Date, default: null },
    carCheck: {
      type: new mongoose.Schema(
        { ok: Boolean, note: { type: String, trim: true, maxlength: 300 }, at: Date },
        { _id: false }
      ),
      default: null,
    },
    carAnswer: {
      type: new mongoose.Schema(
        { agree: Boolean, note: { type: String, trim: true, maxlength: 300 }, at: Date },
        { _id: false }
      ),
      default: null,
    },
    keyAt: { type: Date, default: null },
    returnedOn: { type: Date, default: null },
    extraDays: { type: Number, default: 0, min: 0 },
    extraRentPaise: { type: Number, default: 0, min: 0 },
    penaltyPerDayPaise: { type: Number, default: 0, min: 0 },
    penaltyPaise: { type: Number, default: 0, min: 0 },

    payments: [
      {
        amountPaise: { type: Number, required: true, min: 1 },
        method: { type: String, enum: ["cash", "online"], required: true },
        reference: { type: String, default: "", trim: true, maxlength: 60 },
        note: { type: String, default: "", trim: true, maxlength: 200 },
        paidAt: { type: Date, default: Date.now },
      },
    ],
    tripNote: { type: String, default: "", trim: true, maxlength: 500 },

    proofs: [
      {
        _id: false,
        by: { type: String, enum: ["driver", "customer", "office"], required: true },
        when: { type: String, enum: ["start", "end"], required: true },
        km: { type: Number, required: true, min: 0 },
        image: { url: { type: String, required: true }, publicId: { type: String, default: "" } },
        hash: { type: String, select: false },
        askNew: { type: Boolean, default: false },
        old: {
          type: [
            {
              _id: false,
              url: String,
              publicId: String,
              at: Date,
              hash: { type: String, select: false },
            },
          ],
          default: undefined,
        },
        at: { type: Date, default: Date.now },
      },
    ],
    proofCheck: {
      key: { type: String },
      note: { type: String, trim: true, maxlength: 200 },
      at: { type: Date },
    },
    proofTold: { type: String, select: false },
    fuel: [
      {
        by: { type: String, enum: ["driver", "customer"], required: true },
        driverId: { type: mongoose.Schema.Types.ObjectId, ref: "Driver" },
        fuel: { type: String, enum: ["petrol", "diesel", "cng", "electric"], required: true },
        amountPaise: { type: Number, required: true, min: 1 },
        pair: { type: mongoose.Schema.Types.ObjectId },
        wrotePaise: { type: Number },
        km: { type: Number, default: null, min: 0 },
        note: { type: String, default: "", trim: true, maxlength: 200 },
        image: { url: { type: String, required: true }, publicId: { type: String, default: "" } },
        hash: { type: String, select: false },
        askNew: { type: Boolean, default: false },
        old: {
          type: [
            {
              _id: false,
              url: String,
              publicId: String,
              at: Date,
              hash: { type: String, select: false },
            },
          ],
          default: undefined,
        },
        want: { type: String, enum: ["rent", "back", null], default: null },
        at: { type: Date, default: Date.now },
        status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
        settle: { type: String, enum: ["rent", "cash", "online", "salary", null], default: null },
        answer: { type: String, default: "", trim: true, maxlength: 200 },
        answeredAt: { type: Date, default: null },
      },
    ],
  },
  { timestamps: true }
);

bookingSchema.index({ carId: 1, status: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ driverId: 1, status: 1 });
bookingSchema.index({ deliverId: 1, status: 1 });
bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ createdAt: -1 });
bookingSchema.index({ status: 1, createdAt: -1 });

export const Booking = mongoose.model("Booking", bookingSchema);
