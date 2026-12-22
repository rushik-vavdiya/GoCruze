import { api } from "./client.js";

function data(request) {
  return request.then((res) => res.data.data);
}

// Public: Contact page form
export const sendMessage = (body) => data(api.post("/messages", body));

// Admin
export const getMessages = (params) => data(api.get("/messages", { params }));
export const getMessageStats = () => data(api.get("/messages/stats"));
export const getMessage = (id) => data(api.get(`/messages/${id}`));
export const setMessageStatus = (id, status) => data(api.patch(`/messages/${id}`, { status }));
export const replyToMessage = (id, body) => data(api.post(`/messages/${id}/reply`, body));
export const deleteMessage = (id) => data(api.delete(`/messages/${id}`));

