import { api } from "./client.js";

function data(request) {
  return request.then((res) => res.data.data);
}

// body: { carId, startDate: "YYYY-MM-DD", endDate, drivingOption, pricingType?, note? }
export const createBooking = (body) => data(api.post("/bookings", body));
export const getMyBookings = () => data(api.get("/bookings/me"));
export const cancelBooking = (id) => data(api.patch(`/bookings/${id}/cancel`));
// Date ranges of a car that are already taken
export const getBookedDates = (carId) => data(api.get(`/bookings/car/${carId}/booked`));

// Admin
export const getAllBookings = (params) => data(api.get("/bookings", { params }));
export const getBooking = (id) => data(api.get(`/bookings/${id}`));
export const changeBookingStatus = (id, status) => data(api.patch(`/bookings/${id}/status`, { status }));

// Admin per-km trip: formData has the odometer reading and the meter photo in "image"
export const startTrip = (id, formData) => data(api.patch(`/bookings/${id}/start-trip`, formData));
export const endTrip = (id, formData) => data(api.patch(`/bookings/${id}/end-trip`, formData));

// Admin: record money received. body: { amount (rupees), method: "cash" | "online", reference?, note? }
export const addPayment = (id, body) => data(api.post(`/bookings/${id}/payments`, body));
export const removePayment = (id, paymentId) => data(api.delete(`/bookings/${id}/payments/${paymentId}`));

// Admin: the car came back. body: { returnDate: "YYYY-MM-DD", penaltyPerDay? (rupees) }
export const returnCar = (id, body) => data(api.patch(`/bookings/${id}/return`, body));
