import { ApiError } from "../../utils/ApiError.js";
import { ROLES } from "../../config/roles.js";
import { Review } from "./review.model.js";
import { User } from "../user/user.model.js";
import { readSort, searchRegex } from "../../utils/paginate.js";

const userFields = { path: "userId", select: "name avatar" };

function isAdmin(user) {
  return user?.role === ROLES.ADMIN;
}
function isOwner(review, user) {
  return String(review.userId) === String(user?._id);
}

async function findReview(id) {
  const review = await Review.findById(id);
  if (!review) {
    throw new ApiError(404, "Review not found");
  }
  return review;
}

export async function list(user, query) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

  const filter = { status: "published" };
  if (isAdmin(user)) {
    if (query.status === "hidden" || query.status === "published") {
      filter.status = query.status;
    } else {
      delete filter.status;
    }
  }

  const search = searchRegex(query.search);
  if (search) {
    const users = await User.find({ name: search }).select("_id");
    filter.$or = [{ comment: search }, { userId: { $in: users.map((item) => item._id) } }];
  }

  const sort = readSort(query, ["createdAt", "rating", "status"]);

  const find = Review.find(filter)
    .populate(isAdmin(user) ? userFields : { path: "userId", select: "name" })
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
  // The website only shows the words, the stars, the name and the date
  if (!isAdmin(user)) {
    find.select("userId rating comment createdAt");
  }

  // With no search and only published reviews, the summary below already has the total
  const plain = filter.status === "published" && !search;
  const [items, counted, [summary]] = await Promise.all([
    find,
    plain ? null : Review.countDocuments(filter),
    Review.aggregate([
      { $match: { status: "published" } },
      { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]),
  ]);
  const total = plain ? summary?.count || 0 : counted;

  return {
    items,
    page,
    limit,
    total,
    pages: Math.ceil(total / limit) || 1,
    averageRating: summary ? Math.round(summary.average * 10) / 10 : 0,
    publishedCount: summary ? summary.count : 0,
  };
}

export async function getMine(userId) {
  return Review.findOne({ userId }).populate(userFields);
}

export async function getOne(user, id) {
  const review = await findReview(id);
  if (review.status !== "published" && !isOwner(review, user) && !isAdmin(user)) {
    throw new ApiError(404, "Review not found");
  }
  return review.populate(userFields);
}

export async function create(userId, data) {
  if (await Review.exists({ userId })) {
    throw new ApiError(409, "You have already reviewed the site");
  }

  const review = await Review.create({ ...data, userId });
  return review.populate(userFields);
}

export async function update(user, id, data) {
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
}

export async function remove(user, id) {
  const review = await findReview(id);

  if (!isOwner(review, user) && !isAdmin(user)) {
    throw new ApiError(403, "You can only delete your own review");
  }

  await review.deleteOne();
}
