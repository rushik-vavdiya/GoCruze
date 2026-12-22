import mongoose from 'mongoose'

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    carId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Car',
      required: true
    },
    // Whole days. startDate and endDate are both included in the booking.
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    days: {
      type: Number,
      required: true,
      min: 1
    },
    drivingOption: {
      type: String,
      enum: ['self', 'driver'],
      required: true
    },
    // Copy of the plan price at booking time, so later price changes do not change old bookings
    pricingType: {
      type: String,
      enum: ['daily', 'perKm'],
      required: true
    },
    ratePaise: {
      type: Number,
      required: true
    },
    estimatedPaise: {
      type: Number,
      required: true
    },
    // What the admin needs to prepare the car
    pickupTime: { type: String, default: '10:00' },
    pickupAddress: { type: String, default: '', trim: true, maxlength: 200 },
    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500
    },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled', 'completed'],
      default: 'confirmed'
    },

    // Per-km bookings: price details copied from the plan, and the trip readings entered by the admin
    estimatedKm: { type: Number, default: 0, min: 0 },
    minimumBlockPaise: { type: Number, default: 0, min: 0 },
    allowancePaise: { type: Number, default: 0, min: 0 },
    startOdometer: { type: Number, default: null, min: 0 },
    endOdometer: { type: Number, default: null, min: 0 },
    actualKm: { type: Number, default: null, min: 0 },
    finalPaise: { type: Number, default: null, min: 0 },
    startMeterImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' }
    },
    endMeterImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' }
    },
    tripStartedAt: { type: Date, default: null },
    tripEndedAt: { type: Date, default: null },
    // Late return: the day the car really came back, the extra days, and what they cost
    returnedOn: { type: Date, default: null },
    extraDays: { type: Number, default: 0, min: 0 },
    extraRentPaise: { type: Number, default: 0, min: 0 },
    penaltyPerDayPaise: { type: Number, default: 0, min: 0 },
    penaltyPaise: { type: Number, default: 0, min: 0 },

    // Money received at the office, cash or online (UPI, bank transfer). Entered by the admin.
    payments: [
      {
        amountPaise: { type: Number, required: true, min: 1 },
        method: { type: String, enum: ['cash', 'online'], required: true },
        reference: { type: String, default: '', trim: true, maxlength: 60 },
        note: { type: String, default: '', trim: true, maxlength: 200 },
        paidAt: { type: Date, default: Date.now }
      }
    ],
    tripNote: { type: String, default: '', trim: true, maxlength: 500 }
  },
  { timestamps: true }
)

bookingSchema.index({ carId: 1, status: 1, startDate: 1, endDate: 1 })
bookingSchema.index({ userId: 1, createdAt: -1 })
bookingSchema.index({ createdAt: -1 })
bookingSchema.index({ status: 1, createdAt: -1 })

export const Booking = mongoose.model('Booking', bookingSchema)
