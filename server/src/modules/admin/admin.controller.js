import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as adminService from "./admin.service.js";

export const getStats = asyncHandler(async (req, res) => {
  const data = await adminService.getStats();
  sendResponse(res, 200, "Stats", data);
});

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await adminService.getDashboard();
  sendResponse(res, 200, "Dashboard", data);
});

export const getWaiting = asyncHandler(async (req, res) => {
  const data = await adminService.getWaiting();
  sendResponse(res, 200, "What waits for the office", data);
});

export const listUsers = asyncHandler(async (req, res) => {
  const data = await adminService.listUsers(req.query);
  sendResponse(res, 200, "Users", data);
});

export const updateRole = asyncHandler(async (req, res) => {
  const user = await adminService.updateRole(req.user._id, req.params.id, req.body.role);
  sendResponse(res, 200, "Role updated", { user });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateStatus(req.user._id, req.params.id, req.body.isActive);
  sendResponse(res, 200, user.isActive ? "User unblocked" : "User blocked", { user });
});
