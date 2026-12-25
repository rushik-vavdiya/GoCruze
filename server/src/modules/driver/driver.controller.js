import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as driverService from "./driver.service.js";
import * as events from "../notification/notification.events.js";

export const apply = asyncHandler(async (req, res) => {
  const driver = await driverService.apply(req.user, req.body, req.file);
  events.driverApplied(driver);
  sendResponse(res, 201, "Application sent. Please wait for admin approval.", { driver });
});

export const getMyApplication = asyncHandler(async (req, res) => {
  const driver = await driverService.getMyApplication(req.user._id);
  sendResponse(res, 200, "Your application", { driver });
});

export const getDrivers = asyncHandler(async (req, res) => {
  const result = await driverService.getDrivers(req.query);
  sendResponse(res, 200, "Driver list", result);
});

export const getDriver = asyncHandler(async (req, res) => {
  const driver = await driverService.getDriver(req.params.id);
  sendResponse(res, 200, "Driver", { driver });
});

export const changeStatus = asyncHandler(async (req, res) => {
  const driver = await driverService.changeStatus(req.params.id, req.body.status);
  sendResponse(res, 200, "Driver status changed", { driver });
});

export const approve = asyncHandler(async (req, res) => {
  const driver = await driverService.approve(req.params.id);
  events.driverChecked(driver);
  sendResponse(res, 200, "Driver approved", { driver });
});

export const reject = asyncHandler(async (req, res) => {
  const driver = await driverService.reject(req.params.id, req.body.reason);
  events.driverChecked(driver);
  sendResponse(res, 200, "Driver rejected", { driver });
});
