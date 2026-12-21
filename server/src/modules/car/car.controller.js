import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as carService from "./car.service.js";

export const list = asyncHandler(async (req, res) => {
  const result = await carService.list(req.query);
  sendResponse(res, 200, "Car list", result);
});

export const getOne = asyncHandler(async (req, res) => {
  const car = await carService.getOne(req.params.id);
  sendResponse(res, 200, "Car", { car });
});

export const create = asyncHandler(async (req, res) => {
  const car = await carService.create(req.body, req.files);
  sendResponse(res, 201, "Car created", { car });
});

export const update = asyncHandler(async (req, res) => {
  const car = await carService.update(req.params.id, req.body, req.files);
  sendResponse(res, 200, "Car updated", { car });
});

export const remove = asyncHandler(async (req, res) => {
  await carService.remove(req.params.id);
  sendResponse(res, 200, "Car deleted");
});
