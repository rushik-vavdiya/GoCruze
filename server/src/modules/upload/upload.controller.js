import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { ApiError } from "../../utils/ApiError.js";
import * as uploadService from "./upload.service.js";

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Please choose an image");
  }

  const image = await uploadService.uploadImage(req.file, req.body.fileName, req.body.folder);
  sendResponse(res, 201, "Image uploaded", { image });
});

export const uploadImages = asyncHandler(async (req, res) => {
  if (!req.files?.length) {
    throw new ApiError(400, "Please choose images");
  }

  const images = await uploadService.uploadImages(req.files, req.body.fileName, req.body.folder);
  sendResponse(res, 201, "Images uploaded", { images });
});
