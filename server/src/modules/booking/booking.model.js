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
    tripNote: { type: String, default: '', trim: true, maxlength: 500 }
  },
  { timestamps: true }
)

bookingSchema.index({ carId: 1, status: 1, startDate: 1, endDate: 1 })
bookingSchema.index({ userId: 1, createdAt: -1 })

export const Booking = mongoose.model('Booking', bookingSchema)
