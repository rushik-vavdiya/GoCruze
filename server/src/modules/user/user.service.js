import { ApiError } from "../../utils/ApiError.js";
import { uploadImage, deleteImage } from "../../config/cloudinary.js";
import { Session } from "../auth/session.model.js";
import { Otp } from "../auth/otp.model.js";
import { User } from "./user.model.js";
import { Car } from "../car/car.model.js";
import "../category/category.model.js";
import "../location/location.model.js";
import { ROLES } from "../../config/roles.js";

export const updateProfile = async (user, data) => {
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
};

export const updateAvatar = async (user, file) => {
  if (!file) throw new ApiError(400, "Please choose an image");

  const oldPublicId = user.avatar?.publicId;
  user.avatar = await uploadImage(file.buffer);
  await user.save();
  await deleteImage(oldPublicId);
  return user;
};

export const removeAvatar = async (user) => {
  await deleteImage(user.avatar?.publicId);
  user.avatar = { url: "", publicId: "" };
  await user.save();
  return user;
};

export const deleteAccount = async (userId, password) => {
  const user = await User.findById(userId).select("+password");
  if (!(await user.checkPassword(password))) {
    throw new ApiError(400, "Password is wrong", {
      errors: [{ field: "password", message: "Password is wrong" }],
    });
  }
  if (user.role === ROLES.ADMIN) {
    throw new ApiError(400, "An admin account cannot delete itself");
  }

  await deleteImage(user.avatar?.publicId);
  await Promise.all([Session.deleteMany({ user: user._id }), Otp.deleteMany({ user: user._id })]);
  await user.deleteOne();
};

// Saved cars of the user
export const getWishlist = async (user) => {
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
};

// Adds the car if it is not saved yet, removes it if it is. Returns the list of saved car ids.
export const toggleWishlist = async (user, carId) => {
  const saved = user.wishlist.some((id) => String(id) === String(carId));

  if (saved) {
    user.wishlist = user.wishlist.filter((id) => String(id) !== String(carId));
  } else {
    const car = await Car.exists({ _id: carId });
    if (!car) throw new ApiError(404, "Car not found");
    user.wishlist.push(carId);
  }

  await user.save();
  return user.wishlist.map((id) => String(id));
};
