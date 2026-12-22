import mongoose from 'mongoose'

const planSchema = new mongoose.Schema({
  drivingOption: {
    type: String,
    enum: ['self', 'driver'],
    required: true
  },
  pricingType: {
    type: String,
    enum: ['daily', 'perKm'],
    required: true
  },
  ratePaise: {
    type: Number,
    required: true,
    min: 1
  },
  minimumBlockPaise: {
    type: Number,
    default: 0,
    min: 0
  },
  allowancePaise: {
    type: Number,
    default: 0,
    min: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
})

const imageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true
    },
    publicId: {
      type: String,
      default: ''
    }
  },
  { _id: false }
)

const carSchema = new mongoose.Schema(
  {
    registration: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    make: {
      type: String,
      required: true,
      trim: true
    },
    model: {
      type: String,
      required: true,
      trim: true
    },
    displayName: {
      type: String,
      required: true,
      trim: true
    },
    year: {
      type: Number,
      required: true
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    },
    locationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Location'
    },
    fuel: {
      type: String,
      enum: ['petrol', 'diesel', 'cng', 'electric', 'hybrid'],
      required: true
    },
    transmission: {
      type: String,
      enum: ['manual', 'automatic'],
      required: true
    },
    seats: {
      type: Number,
      required: true,
      min: 1
    },
    colour: {
      type: String,
      default: '',
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    features: {
      type: [String],
      default: []
    },
    images: {
      type: [imageSchema],
      default: []
    },
    documentIds: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document'
    }],
    insuranceExpiry: {
      type: Date
    },
    registrationExpiry: {
      type: Date
    },
    plans: {
      type: [planSchema],
      default: []
    },
    status: {
      type: String,
      enum: ['available', 'maintenance', 'unavailable', 'retired'],
      default: 'available'
    },
    // Can this car be booked right now? Checked on every booking.
    availability: {
      type: String,
      enum: ['available', 'not_available', 'in_service'],
      default: 'available'
    },
    calendarRevision: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
)

carSchema.index({ locationId: 1, status: 1, categoryId: 1 })
carSchema.index({ status: 1, createdAt: -1 })
carSchema.index({ createdAt: -1 })
carSchema.index({ categoryId: 1, status: 1 })

export const Car = mongoose.model('Car', carSchema)
