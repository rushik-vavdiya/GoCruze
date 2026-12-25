import { ApiError } from "../../utils/ApiError.js";
import { ROLES } from "../../config/roles.js";
import { Shift } from "../work/work.model.js";
import * as events from "../notification/notification.events.js";
import { Booking } from "./booking.model.js";
import { getOne, perKmPrice } from "./booking.service.js";

function known(n) {
  return n !== null && n !== undefined;
}

async function metersOf(booking) {
  const shifts = await Shift.find({ bookingId: booking._id }).sort({ startAt: 1 }).lean();
  const byAdmin = known(booking.startOdometer) && !booking.startedByDriver;
  return {
    start: byAdmin ? booking.startOdometer : shifts[0]?.startKm,
    end: shifts.filter((s) => !s.open).at(-1)?.endKm,
  };
}

function billOf(booking, start, end) {
  const actualKm = Math.round((end - start) * 10) / 10;
  const minimumBlockPaise = booking.minimumBlockPaise || booking.ratePaise;
  const price = perKmPrice({ ...booking, minimumBlockPaise }, actualKm);

  return {
    startOdometer: start,
    endOdometer: end,
    actualKm,
    finalPaise: price.total,
  };
}

export const noQuestion = {
  finishAskedAt: null,
  finishByCustomer: null,
  finishByAdmin: null,
  finishNote: "",
  agreedAt: null,
};
export const noBill = { endOdometer: null, actualKm: null, finalPaise: null };

export async function startByDriver(id, startKm) {
  const booking = await Booking.findById(id).select("pricingType").lean();
  const perKm = booking.pricingType === "perKm";

  // Undo question
  const reset = { ...noQuestion };
  if (perKm) {
    Object.assign(reset, noBill);
  }
  await Booking.updateOne(
    { _id: id, status: "confirmed", finishAskedAt: { $ne: null } },
    { $set: reset }
  );

  const start = { tripStartedAt: new Date(), startedByDriver: true };
  if (perKm) {
    start.startOdometer = startKm;
  }
  const started = await Booking.updateOne(
    { _id: id, status: "confirmed", tripStartedAt: null },
    { $set: start }
  );

  if (started.modifiedCount) {
    events.tripStarted(await getOne(id));
  }
}

export async function askFinish(id) {
  const booking = await Booking.findById(id).lean();
  if (booking?.status !== "confirmed" || booking.finishAskedAt) {
    return false;
  }
  const set = { ...noQuestion, finishAskedAt: new Date() };
  if (booking.pricingType === "perKm") {
    const { start, end } = await metersOf(booking);
    if (!known(start) || !known(end) || end < start) {
      events.meterProblem(await getOne(id));
      return false;
    }
    Object.assign(set, billOf(booking, start, end));
  }
  const asked = await Booking.updateOne(
    { _id: id, status: "confirmed", finishAskedAt: null },
    { $set: set }
  );
  if (!asked.modifiedCount) {
    return false;
  }
  events.finishAsked(await getOne(id));
  return true;
}

export async function answerFinish(user, id, { agree, note }) {
  const booking = await Booking.findById(id).lean();
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  const admin = user.role === ROLES.ADMIN;
  if (!admin && String(booking.userId) !== String(user._id)) {
    throw new ApiError(403, "This is not your booking");
  }
  if (booking.status !== "confirmed" || !booking.finishAskedAt || booking.agreedAt) {
    throw new ApiError(409, "There is nothing to agree to now", { code: "NOT_ASKED" });
  }

  let answer = "no";
  if (agree) {
    answer = "yes";
  }
  let mine = "finishByCustomer";
  if (admin) {
    mine = "finishByAdmin";
  }

  // Unchanged booking
  const open = {
    _id: id,
    status: "confirmed",
    agreedAt: null,
    finishAskedAt: booking.finishAskedAt,
    finalPaise: booking.finalPaise ?? null,
  };
  const changes = { [mine]: answer };
  if (!agree) {
    changes.finishNote = note || "";
  }

  const saved = await Booking.findOneAndUpdate(
    open,
    { $set: changes },
    { returnDocument: "after" }
  ).lean();
  if (!saved) {
    throw new ApiError(409, "This was just changed. Please look again.");
  }

  if (!agree) {
    if (booking[mine] !== "no") {
      events.finishRefused(await getOne(id), admin);
    }
    return getOne(id);
  }

  if (saved.finishByAdmin === "yes" && saved.finishByCustomer === "yes") {
    const done = await Booking.updateOne(
      { ...open, finishByAdmin: "yes", finishByCustomer: "yes" },
      { $set: { agreedAt: new Date(), tripEndedAt: booking.finishAskedAt, finishNote: "" } }
    );
    if (done.modifiedCount) {
      events.bothAgreed(await getOne(id));
    }
  }
  return getOne(id);
}

export async function syncMeters(id) {
  const booking = await Booking.findById(id).lean();
  if (booking?.pricingType !== "perKm" || booking.status === "cancelled") {
    return;
  }
  const usedByDriver = booking.startedByDriver || booking.finishedByDriver || booking.finishAskedAt;
  if (!usedByDriver) {
    return;
  }

  const { start, end } = await metersOf(booking);
  if (!known(start)) {
    return;
  }

  const asked = booking.status === "confirmed" && booking.finishAskedAt;
  const finished = booking.finishedByDriver || asked;

  if (finished && known(end) && end >= start) {
    const bill = billOf(booking, start, end);
    const changed = bill.finalPaise !== booking.finalPaise;

    const changes = { ...bill };
    if (asked && changed) {
      Object.assign(changes, { finishByCustomer: null, agreedAt: null, tripEndedAt: null });
    }
    await Booking.updateOne({ _id: id }, { $set: changes });

    if (asked && changed) {
      events.billChanged(await getOne(id));
    }
  } else if (booking.status === "confirmed") {
    await Booking.updateOne({ _id: id }, { $set: { startOdometer: start } });
  }
}
