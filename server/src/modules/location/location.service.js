import { ApiError } from "../../utils/ApiError.js";
import { Location } from "./location.model.js";
import { Car } from "../car/car.model.js";
import { Driver } from "../driver/driver.model.js";
import { pageOfList, readSort, searchRegex, sortList } from "../../utils/paginate.js";

async function findLocation(id) {
  const location = await Location.findById(id);
  if (!location) {
    throw new ApiError(404, "Location not found");
  }
  return location;
}

function sameText(value) {
  return new RegExp(
    `^${String(value)
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
    "i"
  );
}

export async function list(query) {
  const filter = {};
  if (query.country) {
    filter["address.country"] = sameText(query.country);
  }
  if (query.state) {
    filter["address.state"] = sameText(query.state);
  }
  if (query.city) {
    filter["address.city"] = sameText(query.city);
  }
  if (query.active) {
    filter.active = query.active === "true";
  }

  const [locations, carCounts] = await Promise.all([
    Location.find(filter).sort({ name: 1 }).lean(),
    Car.aggregate([{ $group: { _id: "$locationId", count: { $sum: 1 } } }]),
  ]);
  const countById = {};
  for (const row of carCounts) {
    countById[String(row._id)] = row.count;
  }

  let items = locations.map((location) => ({
    ...location,
    carCount: countById[String(location._id)] || 0,
  }));

  const search = searchRegex(query.search);
  if (search) {
    items = items.filter((location) =>
      [
        location.name,
        location.address?.city,
        location.address?.state,
        location.address?.country,
        location.address?.pincode,
      ].some((value) => value && search.test(String(value)))
    );
  }

  items = sortList(
    items,
    readSort(query, ["name", "address.city", "address.state", "carCount", "createdAt", "active"], {
      name: 1,
    })
  );
  return pageOfList(items, query);
}

export function getOne(id) {
  return findLocation(id);
}

export function create(data) {
  return Location.create(data);
}

export async function update(id, data) {
  const location = await findLocation(id);
  const { address, ...fields } = data;

  Object.assign(location, fields);
  if (address) {
    Object.assign(location.address, address);
  }

  await location.save();
  return location;
}

export async function remove(id) {
  const location = await findLocation(id);

  const usedByCar = await Car.exists({ locationId: location._id });
  const usedByDriver = await Driver.exists({ locationId: location._id });
  if (usedByCar || usedByDriver) {
    throw new ApiError(
      409,
      "This location is used by cars or drivers. Set active to false instead."
    );
  }

  await location.deleteOne();
}
