import { ApiError } from "../../utils/ApiError.js";
import { ROLES } from "../../config/roles.js";
import { Document } from "./document.model.js";
import { User } from "../user/user.model.js";
import { Car } from "../car/car.model.js";
import { Driver } from "../driver/driver.model.js";
import { uploadFile, deleteImages } from "../upload/upload.service.js";
import { pageOfList, readPaging, readSort, searchRegex, sortList } from "../../utils/paginate.js";

const kindNames = {
  licence: "Driving licence",
  idProof: "ID proof",
  insurance: "Insurance",
  registration: "Registration certificate",
  pollution: "Pollution certificate",
  other: "Other",
};

function isAdmin(user) {
  return user.role === ROLES.ADMIN;
}

async function findOwner(ownerType, ownerId) {
  let owner = null;

  if (ownerType === "user") {
    owner = await User.findById(ownerId);
  }
  if (ownerType === "car") {
    owner = await Car.findById(ownerId);
  }
  if (ownerType === "driver") {
    owner = await Driver.findById(ownerId);
  }

  if (!owner) {
    throw new ApiError(404, "Owner not found");
  }
  return owner;
}

async function findMyOwnerId(user, ownerType) {
  if (ownerType === "user") {
    return user._id;
  }

  if (ownerType === "driver") {
    const driver = await Driver.findOne({ userId: user._id });
    if (!driver) {
      throw new ApiError(404, "Please apply as a driver first");
    }
    return driver._id;
  }

  throw new ApiError(400, "Owner id is required");
}

function isMyOwner(user, ownerType, owner) {
  if (ownerType === "user") {
    return String(owner._id) === String(user._id);
  }
  if (ownerType === "driver") {
    return String(owner.userId) === String(user._id);
  }
  return false;
}

async function addToOwner(ownerType, ownerId, documentId) {
  if (ownerType === "car") {
    await Car.updateOne({ _id: ownerId }, { $addToSet: { documentIds: documentId } });
  }
  if (ownerType === "driver") {
    await Driver.updateOne({ _id: ownerId }, { $addToSet: { documentIds: documentId } });
  }
}

async function removeFromOwner(ownerType, ownerId, documentId) {
  if (ownerType === "car") {
    await Car.updateOne({ _id: ownerId }, { $pull: { documentIds: documentId } });
  }
  if (ownerType === "driver") {
    await Driver.updateOne({ _id: ownerId }, { $pull: { documentIds: documentId } });
  }
}

async function getOwnerName(ownerType, ownerId) {
  if (ownerType === "user") {
    const user = await User.findById(ownerId, "name");
    return user ? user.name : "Deleted user";
  }
  if (ownerType === "car") {
    const car = await Car.findById(ownerId, "displayName registration");
    return car ? `${car.displayName} (${car.registration})` : "Deleted car";
  }
  if (ownerType === "driver") {
    const driver = await Driver.findById(ownerId, "name");
    return driver ? driver.name : "Deleted driver";
  }
  return "Unknown";
}

async function findDocument(id) {
  const document = await Document.findById(id);
  if (!document) {
    throw new ApiError(404, "Document not found");
  }
  return document;
}

async function checkAccess(user, document) {
  if (isAdmin(user)) {
    return;
  }

  const owner = await findOwner(document.ownerType, document.ownerId);
  if (!isMyOwner(user, document.ownerType, owner)) {
    throw new ApiError(403, "You cannot use this document");
  }
}

export async function saveDocument({ ownerType, ownerId, kind, expiresAt, file, uploadedBy }) {
  const uploaded = await uploadFile(file, kind, "documents");

  try {
    const document = await Document.create({
      ownerType,
      ownerId,
      kind,
      expiresAt,
      file: uploaded,
      uploadedBy,
    });

    await addToOwner(ownerType, ownerId, document._id);
    return document;
  } catch (error) {
    await deleteImages([uploaded]);
    throw error;
  }
}

export async function deleteOwnerDocuments(ownerType, ownerId) {
  const documents = await Document.find({ ownerType, ownerId });

  for (const document of documents) {
    await deleteImages([document.file]);
  }
  await Document.deleteMany({ ownerType, ownerId });
}

export async function createDocument(user, data, file) {
  if (!file) {
    throw new ApiError(400, "Please choose a file");
  }

  let ownerId = data.ownerId;
  if (!ownerId) {
    ownerId = await findMyOwnerId(user, data.ownerType);
  }

  const owner = await findOwner(data.ownerType, ownerId);
  if (!isAdmin(user) && !isMyOwner(user, data.ownerType, owner)) {
    throw new ApiError(403, "You can only upload your own documents");
  }

  return saveDocument({
    ownerType: data.ownerType,
    ownerId: owner._id,
    kind: data.kind,
    expiresAt: data.expiresAt,
    file,
    uploadedBy: user._id,
  });
}

export async function getMyDocuments(user) {
  const driver = await Driver.findOne({ userId: user._id });
  if (!driver) {
    return { items: [], total: 0 };
  }

  const documents = await Document.find({ ownerType: "driver", ownerId: driver._id }).sort({
    createdAt: -1,
  });
  return { items: documents, total: documents.length };
}

function idList(rows) {
  return rows.map((row) => row._id);
}

async function searchFilter(search) {
  const [users, cars, drivers] = await Promise.all([
    User.find({ $or: [{ name: search }, { email: search }] }, "_id").lean(),
    Car.find({ $or: [{ displayName: search }, { registration: search }] }, "_id").lean(),
    Driver.find({ name: search }, "_id").lean(),
  ]);
  const userIds = idList(users);

  const matchKinds = Object.keys(kindNames).filter(
    (kind) => search.test(kind) || search.test(kindNames[kind])
  );

  const choices = [
    { ownerType: "user", ownerId: { $in: userIds } },
    { ownerType: "car", ownerId: { $in: idList(cars) } },
    { ownerType: "driver", ownerId: { $in: idList(drivers) } },
    { uploadedBy: { $in: userIds } },
    { kind: { $in: matchKinds } },
  ];
  for (const type of ["user", "car", "driver"]) {
    if (search.test(type)) {
      choices.push({ ownerType: type });
    }
  }
  return choices;
}

function ownerIds(documents, type) {
  const ids = new Set();
  for (const document of documents) {
    if (document.ownerType === type) {
      ids.add(String(document.ownerId));
    }
  }
  return [...ids];
}

function namesById(rows, nameOf) {
  const names = new Map();
  for (const row of rows) {
    names.set(String(row._id), nameOf(row));
  }
  return names;
}

async function addOwnerNames(documents) {
  const [users, cars, drivers] = await Promise.all([
    User.find({ _id: { $in: ownerIds(documents, "user") } }, "name").lean(),
    Car.find({ _id: { $in: ownerIds(documents, "car") } }, "displayName registration").lean(),
    Driver.find({ _id: { $in: ownerIds(documents, "driver") } }, "name").lean(),
  ]);
  const userNames = namesById(users, (user) => user.name);
  const carNames = namesById(cars, (car) => `${car.displayName} (${car.registration})`);
  const driverNames = namesById(drivers, (driver) => driver.name);

  function ownerNameOf(document) {
    const id = String(document.ownerId);
    if (document.ownerType === "user") {
      return userNames.get(id) || "Deleted user";
    }
    if (document.ownerType === "car") {
      return carNames.get(id) || "Deleted car";
    }
    if (document.ownerType === "driver") {
      return driverNames.get(id) || "Deleted driver";
    }
    return "Unknown";
  }

  return documents.map((document) => ({
    ...document,
    id: String(document._id),
    ownerName: ownerNameOf(document),
  }));
}

export async function getDocuments(query) {
  const filter = {};

  filter.ownerType = { $ne: "user" };
  if (query.ownerType) {
    filter.ownerType = String(query.ownerType);
  }
  if (query.ownerId) {
    filter.ownerId = String(query.ownerId);
  }
  if (query.kind) {
    filter.kind = String(query.kind);
  }
  if (query.reviewStatus) {
    filter.reviewStatus = String(query.reviewStatus);
  }

  const search = searchRegex(query.search);
  if (search) {
    filter.$or = await searchFilter(search);
  }

  const sort = readSort(query, ["createdAt", "expiresAt", "kind", "reviewStatus", "ownerName"]);
  const byOwnerName = "ownerName" in sort;

  let paged = query;
  let order = { ...sort, _id: -1 };
  if (byOwnerName) {
    paged = { ...query, page: undefined, limit: undefined };
    order = { createdAt: -1 };
  }

  const { wantsAll, page, limit } = readPaging(paged);
  let find = Document.find(filter).populate("uploadedBy", "name email").sort(order).lean();
  if (!wantsAll) {
    find = find.skip((page - 1) * limit).limit(limit);
  }
  const [documents, total] = await Promise.all([find, Document.countDocuments(filter)]);

  const items = await addOwnerNames(documents);

  if (byOwnerName) {
    return pageOfList(sortList(items, sort), query);
  }
  if (wantsAll) {
    return { items, total, page: 1, limit: total, pages: 1 };
  }
  return { items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
}

export async function getDocument(user, id) {
  const document = await findDocument(id);
  await checkAccess(user, document);
  return document;
}

export async function verifyDocument(id) {
  const document = await findDocument(id);

  document.reviewStatus = "verified";
  document.rejectReason = "";
  await document.save();
  return document;
}

export async function rejectDocument(id, reason) {
  const document = await findDocument(id);

  document.reviewStatus = "rejected";
  document.rejectReason = reason;
  await document.save();
  return document;
}

export async function deleteDocument(user, id) {
  const document = await findDocument(id);
  await checkAccess(user, document);

  if (document.reviewStatus === "verified" && !isAdmin(user)) {
    throw new ApiError(400, "A verified document can only be deleted by an admin");
  }

  await removeFromOwner(document.ownerType, document.ownerId, document._id);
  await document.deleteOne();
  await deleteImages([document.file]);
}
