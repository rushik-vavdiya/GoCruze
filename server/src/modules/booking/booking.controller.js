import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as bookingService from "./booking.service.js";

export const create = asyncHandler(async (req, res) => {
  const booking = await bookingService.create(req.user._id, req.body);
  sendResponse(res, 201, "Car booked", { booking });
});

export const listMine = asyncHandler(async (req, res) => {
  const items = await bookingService.listMine(req.user._id);
  sendResponse(res, 200, "Your bookings", { items });
});

export const listAll = asyncHandler(async (req, res) => {
  const result = await bookingService.listAll(req.query);
  sendResponse(res, 200, "Booking list", result);
});

export const getOne = asyncHandler(async (req, res) => {
  const booking = await bookingService.getOne(req.params.id);
  sendResponse(res, 200, "Booking", { booking });
});

export const bookedDates = asyncHandler(async (req, res) => {
  const result = await bookingService.bookedDates(req.params.id);
  sendResponse(res, 200, "Booked dates", result);
});

export const changeStatus = asyncHandler(async (req, res) => {
  const booking = await bookingService.changeStatus(req.params.id, req.body.status);
  sendResponse(res, 200, "Booking status updated", { booking });
});

export const startTrip = asyncHandler(async (req, res) => {
  const booking = await bookingService.startTrip(req.params.id, req.body, req.file);
  sendResponse(res, 200, "Trip started", { booking });
});

export const endTrip = asyncHandler(async (req, res) => {
  const booking = await bookingService.endTrip(req.params.id, req.body, req.file);
  sendResponse(res, 200, "Trip completed", { booking });
});

export const cancel = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancel(req.user, req.params.id);
  sendResponse(res, 200, "Booking cancelled", { booking });
});

export const addPayment = asyncHandler(async (req, res) => {
  const booking = await bookingService.addPayment(req.params.id, req.body);
  sendResponse(res, 201, "Payment saved", { booking });
});

export const removePayment = asyncHandler(async (req, res) => {
  const booking = await bookingService.removePayment(req.params.id, req.params.paymentId);
  sendResponse(res, 200, "Payment removed", { booking });
});

export const returnCar = asyncHandler(async (req, res) => {
  const booking = await bookingService.returnCar(req.params.id, req.body);
  sendResponse(res, 200, "Car returned", { booking });
});
