import { ApiError } from "../../utils/ApiError.js";
import { Car } from "./car.model.js";
import { uploadImages, deleteImages } from "../upload/upload.service.js";
import { deleteOwnerDocuments } from "../document/document.service.js";
import { Category } from "../category/category.model.js";
import { Booking } from "../booking/booking.model.js";
import { Location } from "../location/location.model.js";
import { pageOfQuery, readSort, searchRegex } from "../../utils/paginate.js";

async function findCar(id) {
  const car = await Car.findById(id)
    .populate("categoryId", "name slug")
    .populate("locationId", "name address");
  if (!car) {
    throw new ApiError(404, "Car not found");
  }
  return car;
}

export async function getOne(id) {
  const { documentIds, ...car } = (await findCar(id)).toObject();
  return car;
}

async function checkPlateIsFree(registration, carId) {
  if (!registration) {
    return;
  }

  const other = await Car.findOne({ registration, _id: { $ne: carId } });
  if (other) {
    throw new ApiError(409, "A car with this number plate already exists", {
      errors: [{ field: "registration", message: "A car with this number plate already exists" }],
    });
  }
}

function addSimpleFilters(filter, query) {
  if (query.status) {
    filter.status = String(query.status);
  }
  if (query.availability === "available") {
    filter.availability = { $in: ["available", null] };
  } else if (query.availability) {
    filter.availability = String(query.availability);
  }
  if (query.fuel) {
    filter.fuel = String(query.fuel);
  }
  if (query.transmission) {
    filter.transmission = String(query.transmission);
  }
  if (query.categoryId) {
    filter.categoryId = String(query.categoryId);
  }
  if (query.locationId) {
    filter.locationId = String(query.locationId);
  }
}

async function addSearch(filter, search) {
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

export async function list(query) {
  const filter = {};
  addSimpleFilters(filter, query);

  const search = searchRegex(query.search);
  if (search) {
    await addSearch(filter, search);
  }

  const sort = readSort(query, [
    "displayName",
    "year",
    "createdAt",
    "registration",
    "seats",
    "status",
  ]);
  const store = query.view === "store";
  const result = await pageOfQuery(Car, filter, query, {
    sort,
    lean: true,
    select: store
      ? "displayName make model year seats fuel transmission plans images status availability categoryId locationId createdAt"
      : "-documentIds -__v",
    populate: [
      { path: "categoryId", select: "name slug" },
      { path: "locationId", select: "name address" },
    ],
  });
  if (!store) {
    return result;
  }
  // Storefront cards only need the first photo. The car page still loads the full gallery.
  result.items = result.items.map((car) => ({
    ...car,
    images: car.images?.[0] ? [{ url: car.images[0].url }] : [],
  }));
  return result;
}

export async function create(data, files = []) {
  await checkPlateIsFree(data.registration);
  const images = await uploadImages(files, data.displayName, "cars");

  try {
    return await Car.create({ ...data, images });
  } catch (error) {
    await deleteImages(images);
    throw error;
  }
}

export async function update(id, data, files = []) {
  const car = await findCar(id);
  await checkPlateIsFree(data.registration, car._id);
  const oldImages = car.images;
  const newImages = await uploadImages(files, data.displayName || car.displayName, "cars");

  Object.assign(car, data);
  if (newImages.length) {
    car.images = newImages;
  }

  try {
    await car.save();
  } catch (error) {
    await deleteImages(newImages);
    throw error;
  }

  if (newImages.length) {
    await deleteImages(oldImages);
  }
  return car;
}

export async function remove(id) {
  const car = await findCar(id);
  if (await Booking.exists({ carId: car._id, status: "confirmed" })) {
    throw new ApiError(
      409,
      "This car has open bookings. Finish or cancel them first, or set the car to not available."
    );
  }
  await car.deleteOne();
  await deleteImages(car.images);
  await deleteOwnerDocuments("car", car._id);
}
