import { api } from "./client.js";
import { toForm } from "../utils/photo.js";

function data(request) {
  return request.then((res) => res.data.data);
}

// body: { carId, startDate: "YYYY-MM-DD", endDate, drivingOption, pricingType?, note? }. Self drive also sends the files licence and idProof.
export const createBooking = (body) => data(api.post("/bookings", body.licence ? toForm(body) : body));

// Self drive, step by step
export const sendPaper = (id, kind, file) => data(api.post(`/bookings/${id}/papers/${kind}`, toForm({ file }))); // customer: licence or idProof again
export const checkPapers = (id, body) => data(api.patch(`/bookings/${id}/papers`, body)); // admin: { ok, which?: "licence" | "idProof" | "both", note? }
export const handOver = (id, km, image) => data(api.post(`/bookings/${id}/hand-over`, toForm({ km, image }))); // customer, the person who brings the car, or admin
export const bringBack = (id) => data(api.patch(`/bookings/${id}/bring-back`)); // customer
export const takeBack = (id, body) => data(api.post(`/bookings/${id}/take-back`, toForm(body))); // admin: { km, ok: "true" | "false", note?, image? }
export const getMyBookings = () => data(api.get("/bookings/me"));
export const cancelBooking = (id) => data(api.patch(`/bookings/${id}/cancel`));
// Date ranges of a car that are already taken
export const getBookedDates = (carId) => data(api.get(`/bookings/car/${carId}/booked`));
// Stars for the driver after the trip. body: { stars, comment? }
export const rateDriver = (id, body) => data(api.patch(`/bookings/${id}/driver-rating`, body));
// The customer agrees or not with what the driver says about the car. body: { agree, note? }
export const answerCar = (id, body) => data(api.patch(`/bookings/${id}/car-answer`, body));
// Is the trip finished? body: { agree, note? }. Used by the customer and the admin.
export const answerFinish = (id, body) => data(api.patch(`/bookings/${id}/finish-answer`, body));

// Admin
export const getAllBookings = (params) => data(api.get("/bookings", { params })); // { status?, kind?: "driver" | "self", search?, sort?, page?, limit? }
export const getBooking = (id) => data(api.get(`/bookings/${id}`));
export const changeBookingStatus = (id, status) => data(api.patch(`/bookings/${id}/status`, { status }));

// Admin, ride with our driver: the start photos are fine, or not ({ ok, who?: "driver" | "customer" | "both", note? }). At the end: I have the key.
export const checkStart = (id, body) => data(api.patch(`/bookings/${id}/start-check`, body));
export const completeRide = (id) => data(api.patch(`/bookings/${id}/complete`));

// Admin: who is free on the days of this booking, and choosing the driver. driverId null removes the driver.
export const getBookingDrivers = (id) => data(api.get(`/bookings/${id}/drivers`));
export const changeBookingDriver = (id, driverId) => data(api.patch(`/bookings/${id}/driver`, { driverId }));

// Admin per-km trip: formData has the odometer reading and the meter photo in "image"
export const startTrip = (id, formData) => data(api.patch(`/bookings/${id}/start-trip`, formData));
export const endTrip = (id, formData) => data(api.patch(`/bookings/${id}/end-trip`, formData));

// Admin: record money received. body: { amount (rupees), method: "cash" | "online", reference?, note? }
export const addPayment = (id, body) => data(api.post(`/bookings/${id}/payments`, body));
export const removePayment = (id, paymentId) => data(api.delete(`/bookings/${id}/payments/${paymentId}`));

// Admin: the car came back. body: { returnDate: "YYYY-MM-DD", penaltyPerDay? (rupees) }
export const returnCar = (id, body) => data(api.patch(`/bookings/${id}/return`, body));
