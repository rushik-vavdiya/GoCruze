import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as placeService from "./place.service.js";
import * as pincodeService from "./pincode.service.js";

export const getCountries = asyncHandler(async (req, res) => {
  const items = placeService.getCountries();
  res.set("Cache-Control", "public, max-age=86400");
  sendResponse(res, 200, "Countries", { items });
});

export const getStates = asyncHandler(async (req, res) => {
  const items = placeService.getStates(req.params.country);
  res.set("Cache-Control", "public, max-age=86400");
  sendResponse(res, 200, "States", { items });
});

export const getCities = asyncHandler(async (req, res) => {
  const items = placeService.getCities(req.params.country, req.params.state);
  res.set("Cache-Control", "public, max-age=86400");
  sendResponse(res, 200, "Cities", { items });
});

export const findPlaceByPincode = asyncHandler(async (req, res) => {
  const place = await pincodeService.findPlaceByPincode(req.params.pincode);
  sendResponse(res, 200, "Place for this pincode", { place });
});

export const findPincodesByCity = asyncHandler(async (req, res) => {
  const state = String(req.query.state || "");
  const city = String(req.query.city || "");
  if (!state || !city) {
    return sendResponse(res, 200, "Pincodes", { mainPincode: "", items: [] });
  }

  const result = await pincodeService.findPincodesByCity(state, city);
  sendResponse(res, 200, "Pincodes", result);
});
