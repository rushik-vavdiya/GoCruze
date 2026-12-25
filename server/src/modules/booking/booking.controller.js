import { asyncHandler } from "../../utils/asyncHandler.js";
import { ROLES } from "../../config/roles.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as bookingService from "./booking.service.js";
import { answerFinish as answer } from "./booking.auto.js";
import * as proof from "./booking.proof.js";
import * as ride from "./booking.ride.js";
import * as self from "./booking.self.js";

export const create = asyncHandler(async (req, res) => {
  const booking = await bookingService.create(req.user._id, req.body, req.files);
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
  const booking = await bookingService.getOneWithMatch(req.params.id);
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

export const listDrivers = asyncHandler(async (req, res) => {
  const result = await bookingService.listDrivers(req.params.id);
  sendResponse(res, 200, "Drivers for this booking", result);
});

export const changeDriver = asyncHandler(async (req, res) => {
  const booking = await bookingService.changeDriver(req.params.id, req.body.driverId);

  let message = "Driver removed";
  if (booking.driverId || booking.deliverId) {
    message = "Driver chosen";
  }
  sendResponse(res, 200, message, { booking });
});

export const rateDriver = asyncHandler(async (req, res) => {
  const booking = await bookingService.rateDriver(req.user, req.params.id, req.body);
  sendResponse(res, 200, "Thank you for your rating", {
    booking: bookingService.forCustomer(booking),
  });
});

export const answerFinish = asyncHandler(async (req, res) => {
  const booking = await answer(req.user, req.params.id, req.body);

  let message = "Answer saved";
  if (booking.status === "completed") {
    message = "Booking completed";
  }
  let shown = { _id: booking._id, status: booking.status };
  if (req.user.role === ROLES.ADMIN) {
    shown = booking;
  }
  sendResponse(res, 200, message, { booking: shown });
});

export const checkStart = asyncHandler(async (req, res) => {
  const booking = await ride.checkStart(req.params.id, req.body);
  sendResponse(res, 200, "Saved", { booking });
});
export const answerCar = asyncHandler(async (req, res) => {
  await ride.answerCar(req.user, req.params.id, req.body);
  sendResponse(res, 200, "Answer saved");
});
export const completeRide = asyncHandler(async (req, res) => {
  const booking = await ride.completeRide(req.params.id);
  sendResponse(res, 200, "Booking completed", { booking });
});

export const checkPapers = asyncHandler(async (req, res) => {
  const booking = await self.checkPapers(req.params.id, req.body);
  sendResponse(res, 200, "Saved", { booking });
});
export const sendPaper = asyncHandler(async (req, res) => {
  await self.sendPaper(req.user, req.params.id, req.params.kind, req.file);
  sendResponse(res, 201, "Photo sent");
});
export const handOver = asyncHandler(async (req, res) => {
  await self.handOver(req.user, req.params.id, req.body, req.file);
  sendResponse(res, 201, "The car is handed over");
});
export const bringBack = asyncHandler(async (req, res) => {
  await self.bringBack(req.user, req.params.id);
  sendResponse(res, 200, "Our office was told");
});
export const takeBack = asyncHandler(async (req, res) => {
  const booking = await self.takeBack(req.params.id, req.body, req.file);
  sendResponse(res, 200, "Saved", { booking });
});

export const addMeter = asyncHandler(async (req, res) => {
  await proof.addMeter(req.user, req.params.id, req.body, req.file);
  sendResponse(res, 201, "Photo saved");
});
export const addFuel = asyncHandler(async (req, res) => {
  await proof.addFuel(req.user, req.params.id, req.body, req.file);
  sendResponse(res, 201, "Bill sent to the office");
});
export const removeFuel = asyncHandler(async (req, res) => {
  await proof.removeFuel(req.user, req.params.id, req.params.fuelId);
  sendResponse(res, 200, "Bill removed");
});
export const answerFuel = asyncHandler(async (req, res) => {
  const booking = await proof.answerFuel(req.params.id, req.params.fuelId, req.body);
  sendResponse(res, 200, "Saved", { booking });
});

export const askPhoto = asyncHandler(async (req, res) => {
  await proof.askPhoto(req.params.id, req.body);
  sendResponse(res, 200, "Asked for a new photo");
});
export const newPhoto = asyncHandler(async (req, res) => {
  await proof.newPhoto(req.user, req.params.id, req.body, req.file);
  sendResponse(res, 201, "Photo saved");
});
export const confirmMatch = asyncHandler(async (req, res) => {
  await proof.confirmMatch(req.params.id, req.body);
  sendResponse(res, 200, "Saved");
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

  let shown = booking;
  if (req.user.role !== ROLES.ADMIN) {
    shown = bookingService.forCustomer(booking);
  }
  sendResponse(res, 200, "Booking cancelled", { booking: shown });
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
