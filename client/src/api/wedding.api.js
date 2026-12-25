import { api } from "./client.js";

function data(request) {
  return request.then((res) => res.data.data);
}

// Public: the booking forms on the Helicopter and Wedding convoy pages
export const requestWedding = (body) => data(api.post("/weddings", body));

// Admin
export const getWeddings = (params) => data(api.get("/weddings", { params }));
export const getWeddingStats = () => data(api.get("/weddings/stats"));
export const getWedding = (id) => data(api.get(`/weddings/${id}`)).then((r) => r.booking);
export const updateWedding = (id, body) => data(api.patch(`/weddings/${id}`, body)).then((r) => r.booking);
export const deleteWedding = (id) => data(api.delete(`/weddings/${id}`));
