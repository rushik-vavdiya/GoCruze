import { api } from "./client.js";

function data(request) {
  return request.then((res) => res.data.data);
}

// Public
export const getTrips = () => data(api.get("/trips"));
export const getTrip = (id) => data(api.get(`/trips/${id}`));
export const bookTrip = (id, body) => data(api.post(`/trips/${id}/book`, body));

// Admin: trips
export const getAdminTrips = (params) => data(api.get("/trips/admin/all", { params }));
export const createTrip = (body) => data(api.post("/trips", body));
export const updateTrip = (id, body) => data(api.patch(`/trips/${id}`, body));
export const deleteTrip = (id) => data(api.delete(`/trips/${id}`));

export const getTripStats = () => data(api.get("/trips/admin/stats"));

// Admin: bookings
export const getTripBookings = (params) => data(api.get("/trips/bookings", { params }));
export const setTripBookingStatus = (id, status) => data(api.patch(`/trips/bookings/${id}`, { status }));
export const deleteTripBooking = (id) => data(api.delete(`/trips/bookings/${id}`));

// Admin: photos (uses the shared upload route)
export const uploadTripImages = (files) => {
  const body = new FormData();
  files.forEach((file) => body.append("images", file));
  body.append("folder", "trips");
  return data(api.post("/uploads/multiple", body)).then((r) => r.images);
};
