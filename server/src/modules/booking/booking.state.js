const INDIA = 5.5 * 3600000;
function today() {
  return new Date(`${new Date(Date.now() + INDIA).toISOString().slice(0, 10)}T00:00:00.000Z`);
}

export function waitingFilter() {
  return {
    status: "confirmed",
    drivingOption: "driver",
    driverId: null,
    tripStartedAt: null,
    endDate: { $gte: today() },
  };
}

const DAY = 86400000;
const LATE_DAYS = 3;
export function lastDay(b) {
  return Math.max(b.endDate, b.returnedOn || 0, b.tripEndedAt || 0);
}
export function fuelOpen(b) {
  return (
    b.status !== "cancelled" && today() >= b.startDate && today() <= lastDay(b) + LATE_DAYS * DAY
  );
}

export function waitsForDriver(b) {
  return (
    b.status === "confirmed" &&
    b.drivingOption === "driver" &&
    !b.driverId &&
    !b.tripStartedAt &&
    b.endDate >= today()
  );
}

export function startPhotos(b) {
  const of = (by) => (b.proofs || []).find((p) => p.by === by && p.when === "start");
  return { driver: of("driver"), customer: of("customer") };
}
function hasStart(by) {
  return { proofs: { $elemMatch: { by, when: "start" } } };
}
export function startFilter() {
  return {
    status: "confirmed",
    drivingOption: "driver",
    driverId: { $ne: null },
    tripStartedAt: null,
    startOkAt: null,
    $and: [hasStart("driver"), hasStart("customer")],
  };
}
export function startWaits(b) {
  const p = startPhotos(b);
  return (
    b.status === "confirmed" &&
    b.drivingOption === "driver" &&
    !!b.driverId &&
    !b.tripStartedAt &&
    !b.startOkAt &&
    !!p.driver &&
    !!p.customer
  );
}
export function guided(b) {
  return (
    stepped(b) ||
    (b.drivingOption === "driver" && !!(b.startOkAt || b.startedByDriver || b.finishAskedAt))
  );
}

export function stepped(b) {
  return b.drivingOption === "self" && !!b.papers?.licence;
}
function selfFilter() {
  return {
    status: "confirmed",
    drivingOption: "self",
    "papers.licence": { $exists: true },
    tripStartedAt: null,
    endDate: { $gte: today() },
  };
}
export function papersFilter() {
  return { ...selfFilter(), papersOkAt: null };
}
export function bringFilter() {
  return { ...selfFilter(), papersOkAt: { $ne: null }, deliverId: null };
}
export function comesToday(b) {
  return stepped(b) && b.status === "confirmed" && !!b.papersOkAt && !b.tripStartedAt;
}
export function ourPerson(b) {
  return b.driverId || b.deliverId || null;
}
