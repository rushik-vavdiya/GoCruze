import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as adminService from "./admin.service.js";

export const getStats = asyncHandler(async (req, res) => {
  sendResponse(res, 200, "Stats", await adminService.getStats());
});

export const getDashboard = asyncHandler(async (req, res) => {
  sendResponse(res, 200, "Dashboard", await adminService.getDashboard());
});

export const listUsers = asyncHandler(async (req, res) => {
  sendResponse(res, 200, "Users", await adminService.listUsers(req.query));
});

export const updateRole = asyncHandler(async (req, res) => {
  const user = await adminService.updateRole(req.user._id, req.params.id, req.body.role);
  sendResponse(res, 200, "Role updated", { user });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateStatus(req.user._id, req.params.id, req.body.isActive);
  sendResponse(res, 200, user.isActive ? "User unblocked" : "User blocked", { user });
});
