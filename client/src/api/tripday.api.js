// Things on the day of the trip: live location, meter photos, fuel bills and the help button. id is the booking.
import { api } from "./client.js";
import { toForm } from "../utils/photo.js";

const data = (request) => request.then((res) => res.data.data);

// Where the customer and the driver are: { live, me, customer, driver, hereAt, now }
export const getWhere = (id) => data(api.get(`/where/${id}`));
export const shareWhere = (id, place) => data(api.put(`/where/${id}`, place)); // { lat, lng, accuracy }
export const stopWhere = (id) => data(api.delete(`/where/${id}`));
export const planShare = (id, on) => data(api.patch(`/where/${id}/plan`, { on })); // customer: share by itself on the day of the trip
export const iAmHere = (id) => data(api.post(`/where/${id}/here`));

export const addMeterPhoto = (id, body) => data(api.post(`/bookings/${id}/meter`, toForm(body))); // { when: "start" | "end", km, image }

// A photo that is not clear. photo: { what: "meter", key: at } or { what: "fuel", key: _id }
export const askPhoto = (id, photo) => data(api.patch(`/bookings/${id}/photo`, photo)); // admin
export const sendNewPhoto = (id, photo, image) => data(api.post(`/bookings/${id}/photo`, toForm({ ...photo, image })));

export const confirmProof = (id, note) => data(api.patch(`/bookings/${id}/proof-check`, { note })); // admin: I looked at the numbers that do not fit

export const addFuel = (id, body) => data(api.post(`/bookings/${id}/fuel`, toForm(body))); // { fuel, amount (rupees), km?, note?, pair? (the bill the other one sent), image }
export const removeFuel = (id, fuelId) => data(api.delete(`/bookings/${id}/fuel/${fuelId}`));
export const answerFuel = (id, fuelId, answer, more) => data(api.patch(`/bookings/${id}/fuel/${fuelId}`, { answer, ...more })); // rent, cash, online, reject, undo (salary for old bills). more: { note, use: "driver", sure }

export const askHelp = (id, body) => data(api.post(`/help/booking/${id}`, body)); // { kind, text?, lat?, lng? }
export const getHelp = (id) => data(api.get(`/help/booking/${id}`));
export const getOpenHelp = () => data(api.get("/help")); // admin
export const solveHelp = (helpId, answer) => data(api.patch(`/help/${helpId}/solve`, { answer })); // admin
