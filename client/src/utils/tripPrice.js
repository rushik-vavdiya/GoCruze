// Pickup times from 6 am to 10 pm, every half hour
export const TIMES = Array.from({ length: 33 }, (_, i) => `${String(6 + (i >> 1)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

const day = (text) => new Date(`${text}T00:00:00Z`).getTime();

// Price of a trip in paise. Same sums as the server. from and to are "YYYY-MM-DD".
export function tripPrice(plan, from, to, km = 0) {
  const days = from && to ? Math.round((day(to) - day(from)) / 864e5) + 1 : 0;
  const least = plan ? plan.minimumBlockPaise || plan.ratePaise : 0; // smallest bill of a per km plan
  const allowance = (plan?.allowancePaise || 0) * days;
  if (!plan || !days) return { days, least, allowance, total: 0 };
  const rent = plan.pricingType === "daily" ? days * plan.ratePaise : Math.max(least, Math.round(km * plan.ratePaise));
  return { days, least, allowance, total: rent + allowance };
}
