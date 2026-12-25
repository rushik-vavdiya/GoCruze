import { api } from "./client.js";

const data = (request) => request.then((res) => res.data.data);

export const getNotifications = () => data(api.get("/notifications"));
export const readNotification = (id) => data(api.patch(`/notifications/${id}/read`));
export const readAllNotifications = () => data(api.patch("/notifications/read"));

// This browser wants push notifications, or not any more
export const addDevice = (device) => data(api.post("/notifications/devices", device));
export const removeDevice = (endpoint) => data(api.delete("/notifications/devices", { data: { endpoint } }));

// Admin: write a notification to customers
export const sendNotification = (body) => data(api.post("/notifications/send", body));
