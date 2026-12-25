import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as work from "./work.service.js";

function month(req) {
  if (req.query.month) {
    return String(req.query.month);
  }
  return undefined;
}

export const myDay = asyncHandler(async (req, res) => {
  const data = await work.myDay(req.user);
  sendResponse(res, 200, "Your day", data);
});
export const myReport = asyncHandler(async (req, res) => {
  const data = await work.myReport(req.user, month(req));
  sendResponse(res, 200, "Your work", data);
});
export const clockIn = asyncHandler(async (req, res) => {
  const data = await work.clockIn(req.user, req.body, req.file);
  sendResponse(res, 201, "Clocked in", data);
});
export const startPhoto = asyncHandler(async (req, res) => {
  const data = await work.startPhoto(req.user, req.body, req.file);
  sendResponse(res, 201, "Photo sent", data);
});
export const checkCar = asyncHandler(async (req, res) => {
  const data = await work.checkCar(req.user, req.body);
  sendResponse(res, 200, "Sent to the customer and the office", data);
});
export const startBreak = asyncHandler(async (req, res) => {
  const data = await work.startBreak(req.user);
  sendResponse(res, 200, "Break started", data);
});
export const endBreak = asyncHandler(async (req, res) => {
  const data = await work.endBreak(req.user);
  sendResponse(res, 200, "Break ended", data);
});
export const clockOut = asyncHandler(async (req, res) => {
  const data = await work.clockOut(req.user, req.body, req.file);
  sendResponse(res, 200, "Clocked out", data);
});
export const finishTrip = asyncHandler(async (req, res) => {
  const data = await work.finishTrip(req.user, req.body);
  sendResponse(res, 200, "Sent to the customer and the office", data);
});

export const listWork = asyncHandler(async (req, res) => {
  const data = await work.listWork(month(req));
  sendResponse(res, 200, "Work of the drivers", data);
});
export const driverReport = asyncHandler(async (req, res) => {
  const data = await work.driverReport(req.params.id, month(req));
  sendResponse(res, 200, "Work of the driver", data);
});
export const changePay = asyncHandler(async (req, res) => {
  const driver = await work.changePay(req.params.id, req.body);
  sendResponse(res, 200, "Salary changed", { driver });
});
export const addSalary = asyncHandler(async (req, res) => {
  const payment = await work.addSalary(req.params.id, req.body);
  sendResponse(res, 201, "Salary payment saved", { payment });
});
export const removeSalary = asyncHandler(async (req, res) => {
  await work.removeSalary(req.params.id);
  sendResponse(res, 200, "Payment removed");
});
export const fixShift = asyncHandler(async (req, res) => {
  await work.fixShift(req.params.id, req.body);
  sendResponse(res, 200, "Work time changed");
});
