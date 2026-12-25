import { api } from "./client.js";

function data(request) {
  return request.then((res) => res.data.data);
}

// What waits for the office: { bookings, steps, need, fuel, proof, drivers, documents, help }
export const getWaiting = () => data(api.get("/admin/waiting"));

// Drivers
export const getDrivers = (params) => data(api.get("/drivers", { params }));
export const getDriver = (id) => data(api.get(`/drivers/${id}`));
export const approveDriver = (id) => data(api.patch(`/drivers/${id}/approve`));
export const rejectDriver = (id, reason) => data(api.patch(`/drivers/${id}/reject`, { reason }));
export const changeDriverStatus = (id, status) => data(api.patch(`/drivers/${id}/status`, { status }));

// Categories
export const getCategories = (params) => data(api.get("/categories", { params }));
export const getCategory = (id) => data(api.get(`/categories/${id}`));
export const createCategory = (body) => data(api.post("/categories", body));
export const updateCategory = (id, body) => data(api.patch(`/categories/${id}`, body));
export const deleteCategory = (id) => data(api.delete(`/categories/${id}`));

// Reviews
export const getReviews = (params) => data(api.get("/reviews", { params }));
export const updateReview = (id, body) => data(api.patch(`/reviews/${id}`, body));
export const deleteReview = (id) => data(api.delete(`/reviews/${id}`));
