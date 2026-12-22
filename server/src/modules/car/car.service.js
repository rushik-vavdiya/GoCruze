import { ApiError } from "../../utils/ApiError.js";
import { Car } from "./car.model.js";
import { uploadImages, deleteImages } from "../upload/upload.service.js";
import { deleteOwnerDocuments } from "../document/document.service.js";
import { Category } from "../category/category.model.js";
import { Location } from "../location/location.model.js";
import { pageOfQuery, readSort, searchRegex } from "../../utils/paginate.js";

const findCar = async (id) => {
  const car = await Car.findById(id)
    .populate("categoryId", "name slug")
    .populate("locationId", "name address");
  if (!car) throw new ApiError(404, "Car not found");
  return car;
};

export const getOne = (id) => findCar(id);

async function checkPlateIsFree(registration, carId) {
  if (!registration) return;

  const other = await Car.findOne({ registration, _id: { $ne: carId } });
  if (other) {
    throw new ApiError(409, "A car with this number plate already exists", {
      errors: [{ field: "registration", message: "A car with this number plate already exists" }],
    });
  }
}

export const list = async (query) => {
  const filter = {};
  if (query.status) filter.status = String(query.status);
  if (query.availability) {
    // Cars saved before this field existed have no value, and count as "available"
    filter.availability = query.availability === "available" ? { $in: ["available", null] } : String(query.availability);
  }
  if (query.fuel) filter.fuel = String(query.fuel);
  if (query.transmission) filter.transmission = String(query.transmission);
  if (query.categoryId) filter.categoryId = String(query.categoryId);
  if (query.locationId) filter.locationId = String(query.locationId);

  const search = searchRegex(query.search);
  if (search) {
    const plate = new RegExp(search.source.replace(/\s+/g, "\\s*"), "i");
    const [categories, locations] = await Promise.all([
      Category.find({ name: search }).select("_id"),
      Location.find({ $or: [{ name: search }, { "address.city": search }] }).select("_id"),
    ]);
    filter.$or = [
      { displayName: search },
      { make: search },
      { model: search },
      { registration: plate },
      { categoryId: { $in: categories.map((item) => item._id) } },
      { locationId: { $in: locations.map((item) => item._id) } },
    ];
  }

  const sort = readSort(query, ["displayName", "year", "createdAt", "registration", "seats", "status"]);
  return pageOfQuery(Car, filter, query, {
    sort,
    lean: true,
    select: "-documentIds -__v",
    populate: [
      { path: "categoryId", select: "name slug" },
      { path: "locationId", select: "name address" },
    ],
  });
};

export const create = async (data, files = []) => {
  await checkPlateIsFree(data.registration);
  const images = await uploadImages(files, data.displayName, "cars");

  try {
    return await Car.create({ ...data, images });
  } catch (error) {
    await deleteImages(images);
    throw error;
  }
};

export const update = async (id, data, files = []) => {
  const car = await findCar(id);
  await checkPlateIsFree(data.registration, car._id);
  const oldImages = car.images;
  const newImages = await uploadImages(files, data.displayName || car.displayName, "cars");

  Object.assign(car, data);
  if (newImages.length) car.images = newImages;

  try {
    await car.save();
  } catch (error) {
    await deleteImages(newImages);
    throw error;
  }

  if (newImages.length) await deleteImages(oldImages);
  return car;
};

export const remove = async (id) => {
  const car = await findCar(id);
  await car.deleteOne();
  await deleteImages(car.images);
  await deleteOwnerDocuments("car", car._id);
};
