// Choices used by the car list filters
export const fuels = ["petrol", "diesel", "cng", "electric", "hybrid"];
export const transmissions = ["manual", "automatic"];

export const seatOptions = [
  { value: "4", label: "4 or more" },
  { value: "5", label: "5 or more" },
  { value: "7", label: "7 or more" },
];

export const sortOptions = [
  { value: "newest", label: "Newest first" },
  { value: "price-low", label: "Price: low to high" },
  { value: "price-high", label: "Price: high to low" },
  { value: "name", label: "Name: A to Z" },
];

export const filterKeys = ["search", "category", "location", "fuel", "transmission", "seats", "drive"];

export const idOf = (value) => (value && typeof value === "object" ? value._id : value) || "";
export const capitalize = (text = "") => (text === "cng" ? "CNG" : text.charAt(0).toUpperCase() + text.slice(1));

// Price shown on the card: daily plan first, matching the chosen driving option
export function shownPlan(car, drive) {
  const plans = (car.plans || []).filter((plan) => plan.isActive !== false && (!drive || plan.drivingOption === drive));
  return plans.find((plan) => plan.pricingType === "daily") || plans[0] || null;
}

// Price per day in paise, used for sorting. Cars without a daily plan go last.
export function dailyPrice(car, drive) {
  const plan = (car.plans || []).find(
    (plan) => plan.isActive !== false && plan.pricingType === "daily" && (!drive || plan.drivingOption === drive)
  );
  return plan ? plan.ratePaise : Number.MAX_SAFE_INTEGER;
}

// Keeps the cars that match the filters in the address
export function filterCars(cars, filters, sort) {
  const text = filters.search.trim().toLowerCase();

  const result = cars.filter((car) => {
    if (text) {
      const haystack = `${car.displayName} ${car.make} ${car.model} ${car.categoryId?.name || ""} ${car.locationId?.name || ""} ${car.locationId?.address?.city || ""}`.toLowerCase();
      if (!haystack.includes(text)) return false;
    }
    if (filters.category && idOf(car.categoryId) !== filters.category) return false;
    if (filters.location && idOf(car.locationId) !== filters.location) return false;
    if (filters.fuel && car.fuel !== filters.fuel) return false;
    if (filters.transmission && car.transmission !== filters.transmission) return false;
    if (filters.seats && car.seats < Number(filters.seats)) return false;
    if (filters.drive && !(car.plans || []).some((plan) => plan.isActive !== false && plan.drivingOption === filters.drive)) return false;
    return true;
  });

  if (sort === "price-low") result.sort((a, b) => dailyPrice(a, filters.drive) - dailyPrice(b, filters.drive));
  if (sort === "price-high") result.sort((a, b) => dailyPrice(b, filters.drive) - dailyPrice(a, filters.drive));
  if (sort === "name") result.sort((a, b) => a.displayName.localeCompare(b.displayName));
  return result;
}
