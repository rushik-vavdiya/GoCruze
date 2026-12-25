import { api } from "./client.js";

function data(request) {
  return request.then((res) => res.data.data);
}

export const getDocuments = (params) => data(api.get("/documents", { params }));
export const getDocument = (id) => data(api.get(`/documents/${id}`));
export const verifyDocument = (id) => data(api.patch(`/documents/${id}/verify`));
export const rejectDocument = (id, reason) => data(api.patch(`/documents/${id}/reject`, { reason }));
export const deleteDocument = (id) => data(api.delete(`/documents/${id}`));
