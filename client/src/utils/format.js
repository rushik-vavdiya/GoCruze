let rupeeFormat; // slow to build, so it is made with the first price and not while the page starts
export function formatRupees(paise) {
  const rupees = (paise || 0) / 100;
  return "₹" + (rupeeFormat ||= new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 })).format(rupees);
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
  const paidMoney = paid;
  // Fuel the customer paid and the office cut from the rent counts like money we received
  const fuel = (booking.fuel || []).reduce((sum, f) => sum + (f.settle === "rent" ? f.amountPaise : 0), 0);
  paid += fuel;
  // back: the customer gave more than the bill. A cancelled booking costs nothing, so all money goes back.
  const gone = booking.status === "cancelled", due = gone ? 0 : total;
  const balance = Math.max(due - paid, 0), back = Math.max(paid - due, 0);

  let status = "unpaid";
  if (paid > 0 && balance > 0) status = "partial";
  if (paid > 0 && balance === 0) status = "paid";

  return { base, total, paid: paidMoney, fuel, balance, back, status };
}

// A booking with our driver is confirmed only when a driver is chosen. Until then it is "waiting".
// "running" = the trip has started. The server has the same rule in booking.state.js.
export function bookingState(b) {
  const today = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10); // in India
  const waits = b.status === "confirmed" && b.drivingOption === "driver" && !b.driverId && !b.tripStartedAt && String(b.endDate).slice(0, 10) >= today;
  if (b.status === "confirmed" && isStepped(b)) {
    if (b.agreedAt || b.backAt) return "returning";
    if (b.tripStartedAt) return "running";
    if (String(b.endDate).slice(0, 10) < today) return b.status;
    if (!b.papersOkAt) return Object.values(b.papers).some((p) => p?.state === "refused") ? "papersAgain" : "papers"; // the office checks the licence and the ID
    return b.deliverId ? "confirmed" : "bring"; // somebody has to bring the car
  }
  if (b.status === "confirmed" && b.agreedAt) return "returning"; // both agreed: the car, the money and the key come back
  if (b.status === "confirmed" && b.finishAskedAt) return "checking"; // the driver says finished, both sides have to agree
  if (startWaits(b)) return "start"; // both start photos are there, the office has to say OK
  return waits ? "waiting" : b.status === "confirmed" && b.tripStartedAt ? "running" : b.status;
}

// The first day is still to come (in India). The server does not let such a booking be started or completed.
export const notStarted = (b) => String(b.startDate).slice(0, 10) > new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);

// Fuel: with our driver both sides send the same bill, as two entries with the same pair. Same rules as in booking.match.js.
export const otherBill = (b, bill) => (bill.pair && (b.fuel || []).find((f) => f.pair === bill.pair && f.by !== bill.by)) || null;
export const sameBill = (a, c) => a.fuel === c.fuel && Math.abs(a.amountPaise - c.amountPaise) < 100;
export const openBills = (b) => (b.fuel || []).filter((f) => f.status === "pending" && !(f.by === "driver" && otherBill(b, f)));

// A self drive with papers goes step by step, same rule as "stepped" in booking.state.js. Older bookings have no papers.
export const isStepped = (b) => b.drivingOption === "self" && !!b.papers?.licence;
// The person of ours the customer meets: the driver, or who brings the self drive car
export const ourPerson = (b) => b.driverId || b.deliverId || null;

// The start photos of a ride with our driver, before the first clock in
export const startPhotos = (b) => { const of = (by) => (b.proofs || []).find((p) => p.by === by && p.when === "start"); return { driver: of("driver"), customer: of("customer") }; };
// A ride with our driver goes step by step, same rule as "guided" in booking.state.js
export const isGuided = (b) => isStepped(b) || b.drivingOption === "driver" && !!(b.startOkAt || b.startedByDriver || b.finishAskedAt);
export function startWaits(b) {
  if (b.startWaits !== undefined) return b.startWaits; // the dashboard gets only the answer, not the photos
  const p = startPhotos(b);
  return b.status === "confirmed" && b.drivingOption === "driver" && !!b.driverId && !b.tripStartedAt && !b.startOkAt && !!p.driver && !!p.customer;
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
