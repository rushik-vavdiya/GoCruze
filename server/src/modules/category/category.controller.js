import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as categoryService from "./category.service.js";

export const list = asyncHandler(async (req, res) => {
  const result = await categoryService.list(req.query);
  sendResponse(res, 200, "Category list", result);
});

export const getOne = asyncHandler(async (req, res) => {
  const result = await categoryService.getOne(req.params.id);
  sendResponse(res, 200, "Category", result);
});

export const create = asyncHandler(async (req, res) => {
  const category = await categoryService.create(req.body, req.file);
  sendResponse(res, 201, "Category created", { category });
});

export const update = asyncHandler(async (req, res) => {
  const category = await categoryService.update(req.params.id, req.body, req.file);
  sendResponse(res, 200, "Category updated", { category });
});

export const remove = asyncHandler(async (req, res) => {
  await categoryService.remove(req.params.id);
  sendResponse(res, 200, "Category deleted");
});
