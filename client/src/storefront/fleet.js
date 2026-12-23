import { useCallback, useEffect, useState } from "react";
import * as carApi from "../api/car.api.js";
import * as locationApi from "../api/location.api.js";
import { shownPlan } from "../components/cars/filterOptions.js";
import { APP_NAME, CONTACT } from "../config/app.js";
import { getErrorMessage } from "../utils/errors.js";
import { formatRupees } from "../utils/format.js";
import { imageUrl } from "../utils/image.js";
import { CARS } from "./engine.js";
import { STUDIO } from "./studio.js";

/* ---------- Words and numbers ---------- */
export const slugOf = (text = "") => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const isoDay = (d) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
export const today = () => isoDay(new Date());
// Booking dates are whole days, so they are always read as UTC
export const showDay = (value) => (value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "");
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
export const inWords = (n) => WORDS[n] || String(n);
export const timeText = (t = "") => (t ? `${+t.slice(0, 2) % 12 || 12}:${t.slice(3, 5)} ${+t.slice(0, 2) < 12 ? "am" : "pm"}` : "");
export const TEL = `tel:${CONTACT.phone.replace(/\s/g, "")}`;

export function useTitle(title) {
  useEffect(() => {
    if (title) document.title = `${title} | ${APP_NAME}`;
    return () => { document.title = APP_NAME; };
  }, [title]);
}

/* ---------- Cars, types and pickup points, shared by every page ---------- */
let kept = null; // the last answer, so moving between pages shows cars at once while a fresh copy loads

export function useFleet() {
  const [state, setState] = useState({ data: kept, error: "" });
  const load = useCallback(() => {
    let live = true;
    setState((s) => ({ ...s, error: "" }));
    Promise.all([carApi.getCars({ status: "available", all: true }), carApi.getCategories({ all: true }), locationApi.getLocations({ all: true })])
      .then(([cars, types, places]) => {
        kept = { cars: cars.items, categories: types.items.filter((c) => c.active !== false), locations: places.items.filter((l) => l.active !== false) };
        if (live) setState({ data: kept, error: "" });
      })
      .catch((err) => live && setState((s) => ({ ...s, error: getErrorMessage(err) })));
    return () => { live = false; };
  }, []);
  useEffect(() => load(), [load]);
  return { ready: !!state.data, cars: state.data?.cars || [], categories: state.data?.categories || [], locations: state.data?.locations || [], error: state.data ? "" : state.error, reload: load };
}

export const idOf = (value) => (value && typeof value === "object" ? value._id : value) || "";
export const carsOfType = (cars, category) => cars.filter((c) => idOf(c.categoryId) === category._id);
// The real car behind one of the driving cut-outs, if the fleet still has it
export const carFor = (cars, key) => cars.find((c) => slugOf(c.displayName) === CARS[key].row);
export const bySlug = (cars, slug) => cars.find((c) => slugOf(c.displayName) === slug);
export const cutoutOf = (name) => Object.keys(CARS).find((k) => CARS[k].row === slugOf(name));

// The studio photo while the car still has its original first photo, otherwise the photo from the admin panel
export function carPhoto(car, width = 900) {
  const first = car?.images?.[0]?.url || "", slug = slugOf(car?.displayName);
  if (STUDIO[slug] && (!first || first.includes(STUDIO[slug]))) return `/design/fleet/${slug}.webp`;
  return imageUrl(first, width);
}

const plansOf = (car, drive, type) => (car?.plans || []).find((p) => p.isActive !== false && p.drivingOption === drive && p.pricingType === type);
export const dailyRate = (car, drive) => plansOf(car, drive, "daily")?.ratePaise || 0;

// "₹7,500 a day, 7 seats"
export function shortPrice(car) {
  const plan = car && shownPlan(car);
  if (!plan) return "";
  return `${formatRupees(plan.ratePaise)} ${plan.pricingType === "daily" ? "a day" : "per km"}`;
}
