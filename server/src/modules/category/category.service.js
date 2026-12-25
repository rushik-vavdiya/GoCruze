import { ApiError } from "../../utils/ApiError.js";
import { Category } from "./category.model.js";
import { Car } from "../car/car.model.js";
import { pageOfQuery, readSort, searchRegex } from "../../utils/paginate.js";
import { uploadImage, deleteImages } from "../upload/upload.service.js";

function hasImage(image) {
  return Boolean(image?.publicId);
}

function toSlug(text = "") {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function findCategory(id) {
  const category = await Category.findById(id);
  if (!category) {
    throw new ApiError(404, "Category not found");
  }
  return category;
}

async function checkParent(parentId, categoryId) {
  let parent = await findCategory(parentId);

  while (parent) {
    if (String(parent._id) === String(categoryId)) {
      throw new ApiError(400, "A category cannot be inside itself or its own child");
    }
    if (!parent.parentId) {
      break;
    }
    parent = await Category.findById(parent.parentId);
  }
}

export async function list(query = {}) {
  const filter = {};
  if (query.active === "true" || query.active === "false") {
    filter.active = query.active === "true";
  }

  const search = searchRegex(query.search);
  if (search) {
    filter.$or = [{ name: search }, { slug: search }, { description: search }];
  }

  const sort = readSort(query, ["name", "slug", "createdAt", "active"], { name: 1 });
  return pageOfQuery(Category, filter, query, {
    sort,
    lean: true,
    populate: [{ path: "parentId", select: "name" }],
  });
}

export async function getOne(id) {
  const category = await findCategory(id);
  const children = await Category.find({ parentId: category._id }).sort({ name: 1 });
  return { category, children };
}

export async function create(data, file) {
  const slug = toSlug(data.slug || data.name);
  if (!slug) {
    throw new ApiError(400, "Slug is required");
  }
  if (data.parentId) {
    await findCategory(data.parentId);
  }

  const fields = { ...data, slug };
  let image = null;
  if (file) {
    image = await uploadImage(file, data.name, "categories");
    fields.image = image;
  }

  try {
    return await Category.create(fields);
  } catch (error) {
    if (image) {
      await deleteImages([image]);
    }
    throw error;
  }
}

function copyImage(image) {
  if (!hasImage(image)) {
    return null;
  }
  const plain = image.toObject?.() ?? image;
  return { ...plain };
}

export async function update(id, data, file) {
  const category = await findCategory(id);
  const { removeImage, ...fields } = data;

  if (fields.slug !== undefined) {
    fields.slug = toSlug(fields.slug);
    if (!fields.slug) {
      throw new ApiError(400, "Slug is required");
    }
  }
  if (fields.parentId) {
    await checkParent(fields.parentId, category._id);
  }

  const oldImage = copyImage(category.image);
  let newImage = null;
  if (file) {
    newImage = await uploadImage(file, fields.name || category.name, "categories");
  }

  Object.assign(category, fields);
  if (newImage) {
    category.image = newImage;
  } else if (removeImage) {
    category.image = { url: "", publicId: "" };
  }

  try {
    await category.save();
  } catch (error) {
    if (newImage) {
      await deleteImages([newImage]);
    }
    throw error;
  }

  if (oldImage && (newImage || removeImage)) {
    await deleteImages([oldImage]);
  }
  return category;
}

export async function remove(id) {
  const category = await findCategory(id);

  if (await Category.exists({ parentId: category._id })) {
    throw new ApiError(409, "This category has child categories. Move or delete them first.");
  }
  if (await Car.exists({ categoryId: category._id })) {
    throw new ApiError(409, "This category is used by cars. Set active to false instead.");
  }

  await category.deleteOne();
  if (hasImage(category.image)) {
    await deleteImages([category.image]);
  }
}
