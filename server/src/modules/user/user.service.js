import { ApiError } from "../../utils/ApiError.js";
import { uploadImage, deleteImage } from "../../config/cloudinary.js";
import { closeLive } from "../../live.js";
import { Session } from "../auth/session.model.js";
import { Otp } from "../auth/otp.model.js";
import { Notification, PushDevice } from "../notification/notification.model.js";
import { User } from "./user.model.js";
import { Car } from "../car/car.model.js";
import { Booking } from "../booking/booking.model.js";
import { Driver } from "../driver/driver.model.js";
import { Shift } from "../work/work.model.js";
import { dropPapers } from "../booking/booking.self.js";
import { deleteOwnerDocuments } from "../document/document.service.js";
import "../category/category.model.js";
import "../location/location.model.js";
import { ROLES } from "../../config/roles.js";

export async function updateProfile(user, data) {
  if (data.phone && data.phone !== user.phone) {
    const taken = await User.exists({ phone: data.phone, _id: { $ne: user._id } });
    if (taken) {
      throw new ApiError(409, "This phone is already registered", {
        errors: [{ field: "phone", message: "This phone is already registered" }],
      });
    }
  }

  Object.assign(user, data);

  await user.save();
  return user;
}

export async function updateAvatar(user, file) {
  if (!file) {
    throw new ApiError(400, "Please choose an image");
  }

  const oldPublicId = user.avatar?.publicId;
  user.avatar = await uploadImage(file.buffer);
  await user.save();
  await deleteImage(oldPublicId);
  return user;
}

export async function removeAvatar(user) {
  await deleteImage(user.avatar?.publicId);
  user.avatar = { url: "", publicId: "" };
  await user.save();
  return user;
}

async function checkCanDelete(user, driver) {
  if (await Booking.exists({ userId: user._id, status: "confirmed" })) {
    throw new ApiError(
      409,
      "You have an open booking. Cancel or finish it first, or call our office.",
      { code: "OPEN_BOOKING" }
    );
  }
  if (!driver) {
    return;
  }

  const job = await Booking.exists({
    status: "confirmed",
    $or: [{ driverId: driver._id }, { deliverId: driver._id, tripStartedAt: null }],
  });
  if (job) {
    throw new ApiError(409, "You still have jobs. Please call the office first.", {
      code: "OPEN_JOBS",
    });
  }
}

async function deletePapers(userId) {
  const bookings = await Booking.find({ userId, papers: { $exists: true } })
    .select("papers")
    .lean();
  for (const { papers } of bookings) {
    await dropPapers(papers);
  }
  await Booking.updateMany({ userId }, { $unset: { papers: 1 } }, { timestamps: false });
}

async function deleteDriver(driver) {
  await deleteOwnerDocuments("driver", driver._id);

  // Keep history
  if (await Shift.exists({ driverId: driver._id })) {
    await Driver.updateOne(
      { _id: driver._id },
      {
        $set: {
          status: "unavailable",
          verification: "rejected",
          rejectReason: "The account was deleted",
          documentIds: [],
        },
      }
    );
    return;
  }
  await driver.deleteOne();
}

export async function deleteAccount(userId, password) {
  const user = await User.findById(userId).select("+password");
  if (!(await user.checkPassword(password))) {
    throw new ApiError(400, "Password is wrong", {
      errors: [{ field: "password", message: "Password is wrong" }],
    });
  }
  if (user.role === ROLES.ADMIN) {
    throw new ApiError(400, "An admin account cannot delete itself");
  }

  const driver = await Driver.findOne({ userId: user._id });
  await checkCanDelete(user, driver);

  await deleteOwnerDocuments("user", user._id);
  await deletePapers(user._id);
  if (driver) {
    await deleteDriver(driver);
  }
  await deleteImage(user.avatar?.publicId);
  await Promise.all([
    Session.deleteMany({ user: user._id }),
    Otp.deleteMany({ user: user._id }),
    Notification.deleteMany({ user: user._id }),
    PushDevice.deleteMany({ user: user._id }),
  ]);
  await user.deleteOne();
  closeLive(userId);
}

export async function getWishlist(user) {
  const fresh = await User.findById(user._id, "wishlist")
    .populate({
      path: "wishlist",
      select: "-documentIds -__v",
      populate: [
        { path: "categoryId", select: "name slug" },
        { path: "locationId", select: "name address" },
      ],
    })
    .lean();
  return (fresh?.wishlist || []).filter((car) => car);
}

export async function toggleWishlist(user, carId) {
  const saved = user.wishlist.some((id) => String(id) === String(carId));

  if (saved) {
    user.wishlist = user.wishlist.filter((id) => String(id) !== String(carId));
  } else {
    const car = await Car.exists({ _id: carId });
    if (!car) {
      throw new ApiError(404, "Car not found");
    }
    user.wishlist.push(carId);
  }

  await user.save();
  return user.wishlist.map((id) => String(id));
}
