import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as reviewService from "./review.service.js";
import * as events from "../notification/notification.events.js";

export const list = asyncHandler(async (req, res) => {
  const result = await reviewService.list(req.user, req.query);
  sendResponse(res, 200, "Review list", result);
});

export const getMine = asyncHandler(async (req, res) => {
  const review = await reviewService.getMine(req.user._id);
  sendResponse(res, 200, "Your review", { review });
});

export const getOne = asyncHandler(async (req, res) => {
  const review = await reviewService.getOne(req.user, req.params.id);
  sendResponse(res, 200, "Review", { review });
});

export const create = asyncHandler(async (req, res) => {
  const review = await reviewService.create(req.user._id, req.body);
  events.reviewWritten(review, req.user);
  sendResponse(res, 201, "Review created", { review });
});

export const update = asyncHandler(async (req, res) => {
  const review = await reviewService.update(req.user, req.params.id, req.body);
  sendResponse(res, 200, "Review updated", { review });
});

export const remove = asyncHandler(async (req, res) => {
  await reviewService.remove(req.user, req.params.id);
  sendResponse(res, 200, "Review deleted");
});
