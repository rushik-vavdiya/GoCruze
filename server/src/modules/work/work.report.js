export const DAY = 86400000;
const INDIA = 5.5 * 3600000;

export function dayOf(time) {
  const indiaTime = new Date(new Date(time).getTime() + INDIA);
  const date = indiaTime.toISOString().slice(0, 10);
  return new Date(`${date}T00:00:00.000Z`);
}
export function today() {
  return dayOf(Date.now());
}
export function iso(date) {
  return new Date(date).toISOString().slice(0, 10);
}
export function thisMonth() {
  return iso(today()).slice(0, 7);
}

function round1(n) {
  return Math.round(n * 10) / 10;
}
export function kmOf(shift) {
  if (shift.open || shift.endKm === null) {
    return 0;
  }
  return round1(shift.endKm - shift.startKm);
}

export function timeOf(shift, now = Date.now()) {
  const start = new Date(shift.startAt).getTime();
  let end = now;
  if (shift.endAt) {
    end = new Date(shift.endAt).getTime();
  }

  let rest = 0;
  for (const pause of shift.breaks || []) {
    const from = Math.min(new Date(pause.startAt).getTime(), end);
    let to = end;
    if (pause.endAt) {
      to = Math.min(new Date(pause.endAt).getTime(), end);
    }
    rest += Math.max(0, to - from);
  }

  return {
    breakMinutes: Math.round(rest / 60000),
    minutes: Math.max(0, Math.round((end - start - rest) / 60000)),
  };
}

export function payOfDay(shifts) {
  let km = 0;
  let day = 0;
  for (const s of shifts) {
    if (s.open) {
      continue;
    }
    if (s.payType === "perKm") {
      km += Math.round(kmOf(s) * s.ratePaise);
    } else {
      day = Math.max(day, s.ratePaise);
    }
  }
  return km + day;
}

export function groupByDay(shifts) {
  const days = new Map();
  for (const s of shifts) {
    const key = iso(s.date);
    if (!days.has(key)) {
      days.set(key, []);
    }
    days.get(key).push(s);
  }
  return days;
}

export function payOf(shifts) {
  let total = 0;
  for (const dayShifts of groupByDay(shifts).values()) {
    total += payOfDay(dayShifts);
  }
  return total;
}

// Last day
function finishedDay(job) {
  if (job.status === "completed") {
    return dayOf(job.returnedOn || job.tripEndedAt || job.updatedAt).getTime();
  }
  if (job.finishAskedAt) {
    return dayOf(job.finishAskedAt).getTime();
  }
  return Infinity;
}

export function jobDays(jobs, from, until) {
  const days = new Set();
  for (const job of jobs) {
    let chosen = 0;
    if (job.driverChosenAt) {
      chosen = dayOf(job.driverChosenAt);
    }
    const first = Math.max(job.startDate, chosen, from);
    const last = Math.min(job.endDate, finishedDay(job), until);
    for (let time = first; time <= last; time += DAY) {
      days.add(iso(time));
    }
  }
  return days;
}

function sumOf(items, pick) {
  let total = 0;
  for (const item of items) {
    total += pick(item);
  }
  return total;
}

function presentDay(date, shifts) {
  const times = shifts.map((shift) => timeOf(shift));
  return {
    date,
    present: true,
    km: round1(sumOf(shifts, kmOf)),
    minutes: sumOf(times, (time) => time.minutes),
    breakMinutes: sumOf(times, (time) => time.breakMinutes),
    payPaise: payOfDay(shifts),
    shifts,
  };
}

function missedDay(date) {
  return {
    date,
    present: false,
    km: 0,
    minutes: 0,
    breakMinutes: 0,
    payPaise: 0,
    shifts: [],
  };
}

export function monthReport(shifts, jobs, month) {
  const from = new Date(`${month}-01T00:00:00.000Z`);
  const next = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 1));
  const inMonth = shifts.filter((s) => s.date >= from && s.date < next);
  const worked = groupByDay(inMonth);

  // Missed days
  const yesterday = Math.min(next.getTime(), today().getTime()) - DAY;
  const planned = jobDays(jobs, from.getTime(), yesterday);
  const missed = [...planned].filter((date) => !worked.has(date));

  const days = [];
  for (const [date, dayShifts] of worked) {
    days.push(presentDay(date, dayShifts));
  }
  for (const date of missed) {
    days.push(missedDay(date));
  }
  days.sort((a, b) => b.date.localeCompare(a.date));

  const drives = new Set(inMonth.map((s) => String(s.bookingId?._id || s.bookingId)));

  return {
    month,
    days,
    summary: {
      presentDays: worked.size,
      missedDays: missed.length,
      drives: drives.size,
      km: round1(sumOf(days, (day) => day.km)),
      minutes: sumOf(days, (day) => day.minutes),
      breakMinutes: sumOf(days, (day) => day.breakMinutes),
      payPaise: sumOf(days, (day) => day.payPaise),
    },
  };
}
