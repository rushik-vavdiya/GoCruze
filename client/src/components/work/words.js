import { formatRupees } from "../../utils/format.js";

const INDIA = { timeZone: "Asia/Kolkata" }, UTC = { timeZone: "UTC" };

export const kmText = (km) => `${(km || 0).toLocaleString("en-IN")} km`;
export const hoursText = (minutes) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`);
export const timeText = (value) => new Date(value).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", ...INDIA });
// "14:30" becomes 2:30 pm
export const clockText = (text = "") => (text ? new Date(`2000-01-01T${text}:00Z`).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", ...UTC }) : "");
export const dayText = (value, opts) => new Date(value).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", ...UTC, ...opts });
export const datesText = (from, to) => (String(from).slice(0, 10) === String(to).slice(0, 10) ? dayText(from) : `${dayText(from)} to ${dayText(to)}`);
export const payText = (d) => (d.payType === "perDay" ? `${formatRupees(d.payPerDayPaise ?? d.ratePaise)} for each day` : `${formatRupees(d.payPerKmPaise ?? d.ratePaise)} for each km`);

// "Today", "Tomorrow", "In 3 days". `today` comes from the server.
export function whenText(date, today) {
  const days = Math.round((new Date(date) - new Date(today)) / 86400000);
  return days <= 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;
}

export const thisMonth = () => new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 7);
export const monthText = (month) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", ...UTC });
export const moveMonth = (month, by) => { const d = new Date(`${month}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + by); return d.toISOString().slice(0, 7); };
