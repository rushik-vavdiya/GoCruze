import { ApiError } from "../../utils/ApiError.js";
import { Driver } from "./driver.model.js";
import { User } from "../user/user.model.js";
import { ROLES } from "../../config/roles.js";
import { Location } from "../location/location.model.js";
import { Document } from "../document/document.model.js";
import { releaseJobs } from "../booking/booking.drivers.js";
import { saveDocument } from "../document/document.service.js";
import { pageOfQuery, readSort, searchRegex } from "../../utils/paginate.js";

async function changeUserRole(driver, role) {
  if (!driver.userId) {
    return;
  }

  const user = await User.findById(driver.userId._id);

  if (user && user.role !== ROLES.ADMIN) {
    user.role = role;
    await user.save();
  }
}

async function findDriver(id) {
  const driver = await Driver.findById(id)
    .populate("userId", "name email phone avatar")
    .populate("locationId", "name address")
    .populate("documentIds");

  if (!driver) {
    throw new ApiError(404, "Driver not found");
  }
  return driver;
}

export async function apply(user, data, file) {
  if (data.licenceExpiry < new Date()) {
    throw new ApiError(400, "Your licence has expired");
  }

  const location = await Location.findById(data.locationId);
  if (!location) {
    throw new ApiError(404, "Location not found");
  }

  let driver = await Driver.findOne({ userId: user._id });

  if (driver && driver.verification !== "rejected") {
    throw new ApiError(409, "You have already applied");
  }

  if (!driver && !file) {
    throw new ApiError(400, "Please upload your licence");
  }

  const isNew = !driver;
  if (isNew) {
    driver = new Driver({ userId: user._id });
  }

  driver.name = user.name;
  driver.phone = user.phone;
  driver.licenceNumber = data.licenceNumber;
  driver.licenceExpiry = data.licenceExpiry;
  driver.locationId = data.locationId;
  driver.experienceYears = data.experienceYears || 0;
  driver.verification = "pending";
  driver.rejectReason = "";
  driver.status = "unavailable";
  await driver.save();

  if (file) {
    try {
      await saveDocument({
        ownerType: "driver",
        ownerId: driver._id,
        kind: "licence",
        expiresAt: data.licenceExpiry,
        file,
        uploadedBy: user._id,
      });
    } catch (error) {
      if (isNew) {
        await driver.deleteOne();
      }
      throw error;
    }
  }

  return findDriver(driver._id);
}

export async function getMyApplication(userId) {
  const driver = await Driver.findOne({ userId })
    .populate("locationId", "name address")
    .populate("documentIds");

  if (!driver) {
    throw new ApiError(404, "You have not applied yet");
  }
  return driver;
}

export async function getDrivers(query) {
  const filter = {};

  if (query.verification) {
    filter.verification = String(query.verification);
  }
  if (query.status) {
    filter.status = String(query.status);
  }
  if (query.locationId) {
    filter.locationId = String(query.locationId);
  }

  const search = searchRegex(query.search);
  if (search) {
    const users = await User.find({ $or: [{ email: search }, { name: search }] }).select("_id");
    const locations = await Location.find({ name: search }).select("_id");
    filter.$or = [
      { name: search },
      { phone: search },
      { licenceNumber: search },
      { userId: { $in: users.map((item) => item._id) } },
      { locationId: { $in: locations.map((item) => item._id) } },
    ];
  }

  const sort = readSort(query, [
    "name",
    "createdAt",
    "experienceYears",
    "licenceExpiry",
    "verification",
    "status",
  ]);
  return pageOfQuery(Driver, filter, query, {
    sort,
    populate: [
      { path: "userId", select: "name email phone avatar" },
      { path: "locationId", select: "name address" },
    ],
  });
}

export async function getDriver(id) {
  return findDriver(id);
}

export async function changeStatus(id, status) {
  const driver = await findDriver(id);

  if (driver.verification !== "verified" && status === "active") {
    throw new ApiError(400, "Approve this driver first");
  }

  driver.status = status;
  await driver.save();
  return driver;
}

export async function approve(id) {
  const driver = await findDriver(id);

  if (driver.licenceExpiry < new Date()) {
    throw new ApiError(400, "This driver's licence has expired");
  }

  driver.verification = "verified";
  driver.rejectReason = "";
  driver.status = "active";
  await driver.save();

  await changeUserRole(driver, ROLES.DRIVER);

  await Document.updateMany(
    { ownerType: "driver", ownerId: driver._id, reviewStatus: "pending" },
    { reviewStatus: "verified", rejectReason: "" }
  );

  return findDriver(id);
}

export async function reject(id, reason) {
  const driver = await findDriver(id);

  driver.verification = "rejected";
  driver.rejectReason = reason;
  driver.status = "unavailable";
  await driver.save();

  await changeUserRole(driver, ROLES.USER);
  await releaseJobs(driver);

  await Document.updateMany(
    { ownerType: "driver", ownerId: driver._id, reviewStatus: "pending" },
    { reviewStatus: "rejected", rejectReason: reason }
  );

  return findDriver(id);
}
