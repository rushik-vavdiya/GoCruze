import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as locationService from "./location.service.js";

export const list = asyncHandler(async (req, res) => {
  const result = await locationService.list(req.query);
  sendResponse(res, 200, "Location list", result);
});

export const getOne = asyncHandler(async (req, res) => {
  const location = await locationService.getOne(req.params.id);
  sendResponse(res, 200, "Location", { location });
});

export const create = asyncHandler(async (req, res) => {
  const location = await locationService.create(req.body);
  sendResponse(res, 201, "Location created", { location });
});

export const update = asyncHandler(async (req, res) => {
  const location = await locationService.update(req.params.id, req.body);
  sendResponse(res, 200, "Location updated", { location });
});

export const remove = asyncHandler(async (req, res) => {
  await locationService.remove(req.params.id);
  sendResponse(res, 200, "Location deleted");
});
