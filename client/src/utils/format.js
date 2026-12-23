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

// Total, paid and balance of a booking, all in paise, and a payment status: unpaid, partial or paid
export function paymentSummary(booking) {
  const hasFinal = booking.finalPaise !== null && booking.finalPaise !== undefined;
  const base = hasFinal ? booking.finalPaise : booking.estimatedPaise;
  const total = base + (booking.extraRentPaise || 0) + (booking.penaltyPaise || 0);
  let paid = 0;
  for (const payment of booking.payments || []) {
    paid += payment.amountPaise;
  }
  const balance = Math.max(total - paid, 0);

  let status = "unpaid";
  if (paid > 0 && balance > 0) status = "partial";
  if (paid > 0 && balance === 0) status = "paid";

  return { base, total, paid, balance, status };
}

// "12 Jan 2027"
export function formatDate(date) {
  return new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

// "12 Jan – 15 Jan 2027" for a trip, or just one date for a one-day trip
export function tripDates(trip) {
  if (trip.days <= 1) return formatDate(trip.startDate);
  const short = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return `${short(trip.startDate)} – ${formatDate(trip.endDate)}`;
}
