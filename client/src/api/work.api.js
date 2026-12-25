import { api } from "./client.js";
import { toForm } from "../utils/photo.js";

function data(request) {
  return request.then((res) => res.data.data);
}

// The time of the answer is kept, so the running clock is right even when the clock of the phone is not
const day = (request) => data(request).then((d) => ({ ...d, offset: new Date(d.now).getTime() - Date.now() }));

// The driver. The first six all answer with the whole day: jobs, the running clock and today's work.
export const getMyDay = () => day(api.get("/work/me"));
export const sendStartPhoto = (bookingId, startKm, image) => day(api.post("/work/me/start-photo", toForm({ bookingId, startKm, image }))); // the office checks it before the first clock in
export const checkCar = (bookingId, ok, note) => day(api.post("/work/me/car-check", { bookingId, ok, note })); // after both agreed
// The first clock in needs no number and no photo, they come from the start photo
export const clockIn = (bookingId, startKm, image) => day(api.post("/work/me/clock-in", toForm({ bookingId, startKm, image })));
export const startBreak = () => day(api.post("/work/me/break"));
export const endBreak = () => day(api.post("/work/me/resume"));
export const clockOut = (endKm, finished, image) => day(api.post("/work/me/clock-out", toForm({ endKm, finished, image }))); // finished = the whole trip is over
export const finishTrip = (bookingId) => day(api.post("/work/me/finish", { bookingId }));
export const getMyReport = (month) => data(api.get("/work/me/report", { params: { month } })); // month: "2027-01", empty = this month

// Admin
export const getAllWork = (month) => data(api.get("/work/drivers", { params: { month } }));
export const getDriverReport = (id, month) => data(api.get(`/work/drivers/${id}`, { params: { month } }));
export const changePay = (id, body) => data(api.patch(`/work/drivers/${id}/pay`, body)); // { payType: "perKm" | "perDay", perKm, perDay } in rupees
export const addSalary = (id, body) => data(api.post(`/work/drivers/${id}/salary`, body)); // { amount (rupees), method, note? }
export const removeSalary = (paymentId) => data(api.delete(`/work/salary/${paymentId}`));
export const fixShift = (shiftId, body) => data(api.patch(`/work/shifts/${shiftId}`, body)); // { startKm, endKm, endAt? }
