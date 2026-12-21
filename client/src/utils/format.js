export function formatRupees(paise) {
  const rupees = (paise || 0) / 100;
  return "₹" + rupees.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

export function lowestPlan(car) {
  const plans = car.plans || [];
  if (plans.length === 0) {
    return null;
  }

  let lowest = plans[0];
  for (const plan of plans) {
    if (plan.ratePaise < lowest.ratePaise) {
      lowest = plan;
    }
  }
  return lowest;
}

export function planLabel(plan) {
  const unit = plan.pricingType === "daily" ? "/day" : "/km";
  return formatRupees(plan.ratePaise) + unit;
}
