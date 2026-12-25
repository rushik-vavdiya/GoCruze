import { formatRupees } from "../../utils/format.js";

export const FUELS = [{ value: "petrol", label: "Petrol" }, { value: "diesel", label: "Diesel" }, { value: "cng", label: "CNG" }, { value: "electric", label: "Electric charging" }];
export const fuelName = (value) => FUELS.find((f) => f.value === value)?.label || "Fuel";

// What happened with a fuel bill. Same words for the customer and the driver.
export function fuelState(f) {
  if (f.status === "pending" && f.both && !f.other) return ["pending", f.by === "driver" ? "Waits for the customer" : "Waits for the photo of your driver"];
  if (f.status === "approved" && f.by === "driver" && !f.settle) return ["verified", "Accepted"];
  if (f.status === "pending") return ["pending", "The office checks it"];
  if (f.status === "rejected") return ["rejected", "Not accepted"];
  return ["verified", { rent: "Cut from your rent", cash: "Money back in cash", online: "Money back online", salary: "Added to your salary" }[f.settle]];
}

// Both sent the same bill: do they fit?
export const fuelFits = (f, who) => f.other && (f.other.same ? `You and the ${who} sent the same.` : `Not the same: the ${who} wrote ${formatRupees(f.other.amountPaise)}, ${fuelName(f.other.fuel)}.`);

export const HELP = [{ value: "breakdown", label: "Car broke down" }, { value: "accident", label: "Accident" }, { value: "late", label: "Running late" }, { value: "other", label: "Something else" }];
export const helpName = (value) => HELP.find((h) => h.value === value)?.label || "Needs help";

const rad = (d) => (d * Math.PI) / 180;
// Straight line between two places, in metres
export function metres(a, b) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const farText = (m) => (m < 100 ? "less than 100 m" : m < 1000 ? `${Math.round(m / 50) * 50} m` : `${(m / 1000).toFixed(1)} km`);
export function agoText(at, now) {
  const s = Math.max(0, Math.round((new Date(now) - new Date(at)) / 1000));
  return s < 45 ? "now" : s < 5400 ? `${Math.max(1, Math.round(s / 60))} min ago` : `${Math.round(s / 3600)} h ago`;
}
export const mapOf = (p) => `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
export const wayTo = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
export const whenAt = (at) => new Date(at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
export const billsTotal = (list) => formatRupees(list.reduce((sum, f) => sum + f.amountPaise, 0));
