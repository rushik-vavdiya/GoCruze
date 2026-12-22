import { ApiError } from "../../utils/ApiError.js";
import { ROLES } from "../../config/roles.js";
import { Review } from "./review.model.js";
import { User } from "../user/user.model.js";
import { readSort, searchRegex } from "../../utils/paginate.js";

const userFields = { path: "userId", select: "name avatar" };

const isAdmin = (user) => user?.role === ROLES.ADMIN;
const isOwner = (review, user) => String(review.userId) === String(user?._id);

const findReview = async (id) => {
  const review = await Review.findById(id);
  if (!review) throw new ApiError(404, "Review not found");
  return review;
};

export const list = async (user, query) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

  const filter = { status: "published" };
  if (isAdmin(user)) {
    if (query.status === "hidden" || query.status === "published") filter.status = query.status;
    else delete filter.status;
  }

  const search = searchRegex(query.search);
  if (search) {
    const users = await User.find({ name: search }).select("_id");
    filter.$or = [{ comment: search }, { userId: { $in: users.map((item) => item._id) } }];
  }

  const sort = readSort(query, ["createdAt", "rating", "status"]);

  const [items, total, [summary]] = await Promise.all([
    Review.find(filter)
      .populate(userFields)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Review.countDocuments(filter),
    Review.aggregate([
      { $match: { status: "published" } },
      { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]),
  ]);

  return {
    items,
    page,
    limit,
    total,
    pages: Math.ceil(total / limit) || 1,
    averageRating: summary ? Math.round(summary.average * 10) / 10 : 0,
    publishedCount: summary ? summary.count : 0,
  };
};

// The logged-in user's own review, even if an admin has hidden it
export const getMine = async (userId) => {
  return Review.findOne({ userId }).populate(userFields);
};

export const getOne = async (user, id) => {
  const review = await findReview(id);
  if (review.status !== "published" && !isOwner(review, user) && !isAdmin(user)) {
    throw new ApiError(404, "Review not found");
  }
  return review.populate(userFields);
};

export const create = async (userId, data) => {
  if (await Review.exists({ userId })) {
    throw new ApiError(409, "You have already reviewed the site");
  }

  const review = await Review.create({ ...data, userId });
  return review.populate(userFields);
};

export const update = async (user, id, data) => {
  const review = await findReview(id);

  if (!isOwner(review, user) && !isAdmin(user)) {
    throw new ApiError(403, "You can only update your own review");
  }
  if (data.status && !isAdmin(user)) {
    throw new ApiError(403, "Only an admin can change review status");
  }

  Object.assign(review, data);
  await review.save();
  return review.populate(userFields);
};

export const remove = async (user, id) => {
  const review = await findReview(id);

  if (!isOwner(review, user) && !isAdmin(user)) {
    throw new ApiError(403, "You can only delete your own review");
  }

  await review.deleteOne();
};
