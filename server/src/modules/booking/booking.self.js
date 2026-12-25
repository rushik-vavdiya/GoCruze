import { ApiError } from "../../utils/ApiError.js";
import { deleteImages, uploadFile } from "../upload/upload.service.js";
import * as events from "../notification/notification.events.js";
import { today } from "../work/work.report.js";
import { Booking } from "./booking.model.js";
import { stepped } from "./booking.state.js";
import { checkMatch, photoFields, roleIn, savePhoto } from "./booking.proof.js";
import { getOne, lateFields, perKmPrice } from "./booking.service.js";

function changed() {
  return new ApiError(409, "This was just changed. Please look again.");
}
const PAPERS = { licence: "driving licence", idProof: "ID" };

async function find(id, secret = false) {
  const query = Booking.findById(id);
  const booking = await (secret ? query.select("+proofs.hash +proofs.old.hash") : query).lean();
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }
  if (!stepped(booking)) {
    throw new ApiError(409, "This is only for self drive bookings", { code: "NOT_SELF_DRIVE" });
  }
  if (booking.status !== "confirmed") {
    throw new ApiError(409, `This booking is ${booking.status}`);
  }
  return booking;
}

export function needPapers(files) {
  const missing = Object.keys(PAPERS).filter((kind) => !files?.[kind]?.[0]);
  if (!missing.length) {
    return;
  }

  const names = missing.map((kind) => PAPERS[kind]).join(" and your ");
  const errors = missing.map((kind) => ({
    field: kind,
    message: `Add a photo of your ${PAPERS[kind]}`,
  }));
  throw new ApiError(400, `Add a photo of your ${names}`, { code: "PAPERS_NEEDED", errors });
}
function paperOf(image) {
  return { image, state: "pending", note: "", at: new Date() };
}

export async function uploadPapers(files) {
  const papers = {};
  try {
    for (const kind of Object.keys(PAPERS)) {
      papers[kind] = paperOf(await uploadFile(files[kind][0], kind, "documents"));
    }
  } catch (error) {
    await dropPapers(papers);
    throw error;
  }
  return papers;
}
export function dropPapers(papers) {
  const images = Object.keys(PAPERS).map((kind) => papers?.[kind]?.image);
  return deleteImages(images.filter(Boolean));
}

export async function checkPapers(id, { ok, which, note }) {
  const booking = await find(id);
  const { papers } = booking;
  if (booking.papersOkAt) {
    throw new ApiError(409, "You already said OK to these papers", { code: "NOT_NOW" });
  }
  if (ok && Object.values(papers).some((p) => p.state === "refused")) {
    throw new ApiError(409, "You asked for a new photo. Please wait for it.", {
      code: "PAPERS_MISSING",
    });
  }

  let names = [which];
  if (ok || which === "both") {
    names = Object.keys(PAPERS);
  }

  const set = {};
  if (ok) {
    set.papersOkAt = new Date();
  }
  for (const kind of names) {
    if (ok) {
      set[`papers.${kind}.state`] = "ok";
      set[`papers.${kind}.note`] = "";
    } else {
      set[`papers.${kind}.state`] = "refused";
      set[`papers.${kind}.note`] = note;
    }
  }

  const saved = await Booking.updateOne({ _id: id, updatedAt: booking.updatedAt }, { $set: set });
  if (!saved.modifiedCount) {
    throw changed();
  }

  const fresh = await getOne(id);
  if (ok) {
    events.papersFine(fresh);
  } else {
    const refused = names.map((kind) => PAPERS[kind]).join(" and ");
    events.papersRefused(fresh, refused, note);
  }
  return fresh;
}

export async function sendPaper(user, id, kind, file) {
  if (!PAPERS[kind]) {
    throw new ApiError(404, "Choose licence or ID");
  }
  const booking = await find(id);
  if (String(booking.userId) !== String(user._id)) {
    throw new ApiError(403, "This is not your booking");
  }
  if (booking.papersOkAt) {
    throw new ApiError(409, "Our office already said OK to your papers", { code: "NOT_NOW" });
  }
  if (!file) {
    throw new ApiError(400, "Add a photo", { errors: [{ field: "file", message: "Add a photo" }] });
  }
  const image = await uploadFile(file, kind, "documents");
  const saved = await Booking.updateOne(
    { _id: id, status: "confirmed", papersOkAt: null, updatedAt: booking.updatedAt },
    { $set: { [`papers.${kind}`]: paperOf(image) } }
  );
  if (!saved.modifiedCount) {
    await deleteImages([image]);
    throw changed();
  }
  await deleteImages([booking.papers[kind].image]);
  events.papersCame(await getOne(id), PAPERS[kind]);
}

function billOf(booking, start, end) {
  const actualKm = Math.round((end - start) * 10) / 10;
  const bill = { actualKm };
  if (booking.pricingType === "perKm") {
    const minimumBlockPaise = booking.minimumBlockPaise || booking.ratePaise;
    bill.finalPaise = perKmPrice({ ...booking, minimumBlockPaise }, actualKm).total;
  }
  return bill;
}
function known(n) {
  return n !== null && n !== undefined;
}

function checkHandOver(booking, office, km) {
  const now = today();
  if (!booking.papersOkAt) {
    throw new ApiError(409, "First our office has to check the licence and the ID", {
      code: "PAPERS_OPEN",
    });
  }
  if (booking.tripStartedAt && !office) {
    throw new ApiError(409, "The car is already handed over", { code: "ALREADY_ADDED" });
  }
  if (!office && !booking.deliverId) {
    throw new ApiError(409, "First our office chooses who brings the car", { code: "NOT_NOW" });
  }
  if (now < booking.startDate) {
    throw new ApiError(409, "You can do this on the day the trip starts", { code: "NOT_NOW" });
  }
  if (!booking.tripStartedAt && now > booking.endDate) {
    throw new ApiError(409, "The dates of this booking are over. Please call our office.", {
      code: "NOT_NOW",
    });
  }
  if (known(booking.endOdometer) && km > booking.endOdometer) {
    throw new ApiError(
      400,
      `At the end the meter showed ${booking.endOdometer} km, the start cannot be higher`,
      { errors: [{ field: "km", message: "Higher than at the end" }] }
    );
  }
}

export async function handOver(user, id, { km }, file) {
  const booking = await find(id, true);
  const by = await roleIn(user, booking);
  const office = by === "admin";
  checkHandOver(booking, office, km);

  const image = await savePhoto(file, `meter-start-${id}`);
  const at = new Date();

  let from = by;
  if (office) {
    from = "office";
  }
  const allProofs = booking.proofs || [];
  const old = allProofs.filter((p) => p.by === "office" && p.when === "start");
  const proofs = allProofs.filter((p) => !old.includes(p));
  proofs.push({ by: from, when: "start", km, ...photoFields(image), at });

  const changes = {
    proofs,
    startOdometer: km,
    tripStartedAt: booking.tripStartedAt || at,
  };
  if (known(booking.endOdometer)) {
    Object.assign(changes, billOf(booking, km, booking.endOdometer));
  }

  const saved = await Booking.updateOne(
    { _id: id, status: "confirmed", updatedAt: booking.updatedAt },
    { $set: changes }
  );
  if (!saved.modifiedCount) {
    await deleteImages([image]);
    throw changed();
  }

  await deleteImages(old.map((p) => p.image));
  if (!booking.tripStartedAt) {
    events.carGiven(await getOne(id), by);
  }
  await checkMatch(id);
}

export async function bringBack(user, id) {
  const booking = await find(id);
  if (String(booking.userId) !== String(user._id)) {
    throw new ApiError(403, "This is not your booking");
  }
  if (booking.agreedAt) {
    throw new ApiError(409, "The car is already back", { code: "NOT_NOW" });
  }
  if (!booking.tripStartedAt) {
    throw new ApiError(409, "You do not have the car yet", { code: "NOT_NOW" });
  }

  const saved = await Booking.updateOne(
    { _id: id, backAt: null, agreedAt: null },
    { $set: { backAt: new Date() } }
  );
  if (saved.modifiedCount) {
    events.carOnTheWayBack(await getOne(id));
  }
}

export async function takeBack(id, { km, ok, note }, file) {
  const booking = await find(id, true);
  const allProofs = booking.proofs || [];
  const last = allProofs.find((p) => p.by === "office" && p.when === "end");

  if (!booking.tripStartedAt) {
    throw new ApiError(409, "The customer does not have the car yet", { code: "NOT_NOW" });
  }
  if (km < booking.startOdometer) {
    throw new ApiError(
      400,
      `At the start the meter showed ${booking.startOdometer} km, it cannot be lower now`,
      { errors: [{ field: "km", message: "Lower than at the start" }] }
    );
  }

  let image = null;
  if (file || !last) {
    image = await savePhoto(file, `meter-end-${id}`);
  }
  const at = new Date();

  let proof;
  if (image) {
    proof = { by: "office", when: "end", km, ...photoFields(image), at };
  } else {
    proof = { ...last, km };
  }

  const check = { ok, note: note || "", at };
  const sameCheck =
    booking.carCheck && booking.carCheck.ok === ok && booking.carCheck.note === check.note;

  const proofs = allProofs.filter((p) => p !== last);
  proofs.push(proof);
  const changes = { proofs, endOdometer: km, ...billOf(booking, booking.startOdometer, km) };
  if (!sameCheck) {
    Object.assign(changes, { carCheck: check, carAnswer: null });
  }
  if (!booking.agreedAt) {
    Object.assign(changes, { agreedAt: at, tripEndedAt: at, ...lateFields(booking, today()) });
  }

  const saved = await Booking.updateOne(
    { _id: id, status: "confirmed", updatedAt: booking.updatedAt },
    { $set: changes }
  );
  if (!saved.modifiedCount) {
    if (image) {
      await deleteImages([image]);
    }
    throw changed();
  }
  if (image && last) {
    await deleteImages([last.image]);
  }

  const fresh = await getOne(id);
  events.carBackChecked(fresh);
  await checkMatch(id);
  return fresh;
}
