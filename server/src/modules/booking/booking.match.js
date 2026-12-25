const NEAR = 5;
function known(n) {
  return n !== null && n !== undefined;
}
function near(a, b) {
  return Math.abs(a - b) <= NEAR;
}
function byTime(a, b) {
  return new Date(a.at) - new Date(b.at);
}
function km(n) {
  return `${Math.round(n * 10) / 10} km`;
}
function rupees(paise) {
  return `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
}

function ends(b) {
  const all = [...(b.proofs || [])].sort(byTime);
  const of = (by, when) => all.filter((p) => p.by === by && p.when === when);
  const last = all.filter((p) => p.by === "driver").at(-1);
  const over = b.status === "completed" || !!b.finishAskedAt;
  const office = (when) => of("office", when)[0];
  return {
    all,
    office: { start: office("start"), end: office("end") },
    driver: {
      start: of("driver", "start")[0],
      end: over && last?.when === "end" ? last : undefined,
    },
    customer: { start: of("customer", "start")[0], end: of("customer", "end")[0] },
  };
}

// Same stage
function compareStage(word, driver, customer) {
  if (!near(driver.km, customer.km)) {
    const apart = km(Math.abs(driver.km - customer.km));
    return {
      ok: false,
      text: `${word}, the driver wrote ${km(driver.km)} and the customer wrote ${km(customer.km)}. That is ${apart} apart.`,
    };
  }
  if (driver.km === customer.km) {
    return {
      ok: true,
      text: `${word}, the driver and the customer wrote the same (${km(driver.km)}).`,
    };
  }
  return {
    ok: true,
    text: `${word}, the numbers fit: the driver wrote ${km(driver.km)}, the customer ${km(customer.km)}.`,
  };
}

function clockedOutLines(driverPhotos) {
  const lines = [];
  for (let i = 1; i < driverPhotos.length; i++) {
    const before = driverPhotos[i - 1];
    const photo = driverPhotos[i];
    if (photo.when === "start" && before.when === "end" && !near(photo.km, before.km)) {
      const driven = km(Math.abs(photo.km - before.km));
      lines.push({
        ok: false,
        text: `The car drove ${driven} while the driver was clocked out (${km(before.km)}, then ${km(photo.km)}).`,
      });
    }
  }
  return lines;
}

function fuelLines(booking, from, to) {
  const lines = [];
  for (const bill of booking.fuel || []) {
    if (!known(bill.km) || bill.status === "rejected") {
      continue;
    }
    const tooLow = known(from) && bill.km < from - NEAR;
    const tooHigh = known(to) && bill.km > to + NEAR;
    if (tooLow || tooHigh) {
      lines.push({
        ok: false,
        text: `The fuel bill of ${rupees(bill.amountPaise)} says ${km(bill.km)}. That is not between the start and the end of this trip.`,
      });
    }
  }
  return lines;
}

function billLines(booking, driver) {
  const checks = [
    ["start", booking.startOdometer, driver.start?.km],
    ["end", booking.endOdometer, driver.end?.km],
  ];

  const lines = [];
  for (const [word, bill, photo] of checks) {
    if (known(bill) && known(photo) && !near(bill, photo)) {
      lines.push({
        ok: null,
        text: `The bill uses ${km(bill)} for the ${word}, the photo of the driver says ${km(photo)}. Our office changed it.`,
      });
    }
  }
  return lines;
}

export function matchOf(b) {
  const { all, driver, customer, office } = ends(b);
  if (!all.length && !(b.fuel || []).length) {
    return null;
  }

  const lines = [];
  let compared = 0;

  const stages = [
    ["start", "At the start"],
    ["end", "At the end"],
  ];
  for (const [when, word] of stages) {
    if (driver[when] && customer[when]) {
      compared++;
      lines.push(compareStage(word, driver[when], customer[when]));
    }
  }

  const driverPhotos = all.filter((p) => p.by === "driver");
  lines.push(...clockedOutLines(driverPhotos));

  const from = office.start?.km ?? driver.start?.km ?? customer.start?.km;
  const to = office.end?.km ?? driver.end?.km ?? customer.end?.km;
  lines.push(...fuelLines(b, from, to));

  if (b.pricingType === "perKm") {
    lines.push(...billLines(b, driver));
  }
  if (b.status === "completed" && !customer.start && !customer.end && !office.end) {
    lines.push({ ok: null, text: "The customer added no photos, so there is only one side." });
  }

  const wrongLines = lines.filter((line) => line.ok === false);
  const wrong = wrongLines.map((line) => line.text).join("|");
  const checked = !!wrong && b.proofCheck?.key === wrong;

  let state = "one";
  if (wrong && checked) {
    state = "checked";
  } else if (wrong) {
    state = "check";
  } else if (compared) {
    state = "match";
  }

  let note = "";
  let checkedAt = null;
  if (checked) {
    note = b.proofCheck.note || "";
    checkedAt = b.proofCheck.at;
  }

  return { state, lines, key: wrong, note, checkedAt };
}

export function needsBoth(b, bill) {
  return !!bill.pair && b.drivingOption === "driver";
}
export function otherBill(b, bill) {
  return (
    (bill.pair &&
      (b.fuel || []).find((f) => String(f.pair) === String(bill.pair) && f.by !== bill.by)) ||
    null
  );
}
export function sameBill(a, c) {
  return a.fuel === c.fuel && Math.abs(a.amountPaise - c.amountPaise) < 100;
}
export function openBills(b) {
  return (b.fuel || []).filter(
    (f) => f.status === "pending" && !(f.by === "driver" && otherBill(b, f))
  );
}
export function billReady(b, f) {
  return !needsBoth(b, f) || !!otherBill(b, f);
}
function showBill(booking, bill) {
  const { image, old, driverId, ...fields } = bill;
  const other = otherBill(booking, fields);

  let otherInfo = other;
  if (other) {
    const amountPaise = fields.wrotePaise || fields.amountPaise;
    otherInfo = {
      amountPaise: other.amountPaise,
      fuel: other.fuel,
      same: sameBill({ ...fields, amountPaise }, other),
    };
  }

  return {
    ...fields,
    image: { url: image.url },
    both: needsBoth(booking, fields),
    other: otherInfo,
  };
}

export function fuelFor(b, who, mine = () => true) {
  const all = b.fuel || [];
  const ownBills = all.filter((f) => f.by === who && mine(f));

  const waiting = all.filter(
    (f) => f.by !== who && f.status === "pending" && needsBoth(b, f) && !otherBill(b, f)
  );

  return {
    fuel: ownBills.map((bill) => showBill(b, bill)),
    fuelWaits: waiting.map((f) => ({ pair: f.pair, at: f.at })),
  };
}

export function matchForPeople(b) {
  const { driver, customer } = ends(b);

  const gaps = [];
  for (const when of ["start", "end"]) {
    if (driver[when] && customer[when]) {
      gaps.push(Math.abs(driver[when].km - customer[when].km));
    }
  }
  if (!gaps.length) {
    return null;
  }

  const apart = Math.round(Math.max(...gaps) * 10) / 10;
  const checked = matchOf(b).state === "checked";
  return { same: apart <= NEAR, apart, checked };
}
