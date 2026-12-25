import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { ROLES, ROLE_LIST } from "../../config/roles.js";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLE_LIST, default: ROLES.USER },

    avatar: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },

    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Car" }],

    isEmailVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    lastLoginAt: Date,
    passwordChangedAt: Date,
  },
  { timestamps: true }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) {
    this.passwordChangedAt = new Date();
  }
});

userSchema.methods.checkPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    delete ret.password;
    if (ret.avatar) {
      delete ret.avatar.publicId;
    }
    return ret;
  },
});

export const User = mongoose.model("User", userSchema);
