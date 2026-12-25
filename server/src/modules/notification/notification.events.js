import { User } from "../user/user.model.js";
import { Driver } from "../driver/driver.model.js";
import { tellCarDates } from "../../live.js";
import { notifyAdmins, notifyUser, ownerOf } from "./notification.service.js";
import { ourPerson, stepped, waitsForDriver } from "../booking/booking.state.js";

// Never throw
function safe(work) {
  return function (...args) {
    return Promise.resolve()
      .then(() => work(...args))
      .catch((error) => console.error("Notification failed:", error.message));
  };
}

function day(date) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}
function rupees(paise) {
  return `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
}
function seats(n) {
  if (n === 1) {
    return `${n} seat`;
  }
  return `${n} seats`;
}
function short(text) {
  let result = text;
  if (text.length > 120) {
    result = `${text.slice(0, 117)}...`;
  }
  return result.replace(/\s+/g, " ");
}
function idOf(person) {
  return person?._id || person;
}
function carOf(booking) {
  return booking.carId?.displayName || "Your car";
}
function datesOf(booking) {
  return `${day(booking.startDate)} to ${day(booking.endDate)}`;
}
function weddingName(w) {
  if (w.kind === "helicopter") {
    return "helicopter";
  }
  return "wedding convoy";
}

export const carBooked = safe(async (booking) => {
  tellCarDates(idOf(booking.carId));
  const customer = await User.findById(booking.userId).select("name").lean();
  const waits = waitsForDriver(booking);
  const who = customer?.name || "A customer";
  const link = `/admin/bookings/${booking._id}`;

  if (stepped(booking)) {
    return Promise.all([
      notifyUser(booking.userId, {
        type: "car",
        title: "We got your booking",
        text: `${carOf(booking)}, ${datesOf(booking)}. The car is reserved. We check your licence and ID now.`,
        link: "/bookings",
      }),
      notifyAdmins({
        type: "car",
        title: "New self drive, check the papers",
        text: `${who} booked ${carOf(booking)}, ${datesOf(booking)}`,
        link,
      }),
    ]);
  }

  let title = "Your car is booked";
  let note = "See you at pickup.";
  let adminTitle = "New car booking";
  if (waits) {
    title = "We got your booking";
    note = "The car is reserved. We will tell you soon who drives you.";
    adminTitle = "New booking, choose a driver";
  }

  await Promise.all([
    notifyUser(booking.userId, {
      type: "car",
      title,
      text: `${carOf(booking)}, ${datesOf(booking)}. ${note}`,
      link: "/bookings",
    }),
    notifyAdmins({
      type: "car",
      title: adminTitle,
      text: `${who} booked ${carOf(booking)}, ${datesOf(booking)}`,
      link,
    }),
  ]);
});

function statusWords(booking) {
  if (waitsForDriver(booking)) {
    return [
      "Your booking is open again",
      "is reserved for you. We will tell you soon who drives you",
    ];
  }
  if (booking.status === "confirmed") {
    return ["Your booking is confirmed", "is confirmed again"];
  }
  if (booking.status === "cancelled") {
    return ["Your booking was cancelled", "was cancelled. Contact us if this is a mistake"];
  }
  if (booking.driverId) {
    return ["Your trip is complete", "is complete. You can give your driver stars"];
  }
  return ["Your trip is complete", "is complete. Thank you for driving with us"];
}

export const carStatusChanged = safe(async (booking) => {
  tellCarDates(idOf(booking.carId));
  const [title, words] = statusWords(booking);

  let link = "/bookings";
  if (booking.status === "completed") {
    link = "/bookings?tab=past";
  }

  await notifyUser(idOf(booking.userId), {
    type: "car",
    title,
    text: `${carOf(booking)}, ${datesOf(booking)}, ${words}.`,
    link,
  });
});

export const carCancelledByCustomer = safe(async (booking, customer) => {
  tellCarDates(idOf(booking.carId));
  await Promise.all([
    notifyUser(customer._id, {
      type: "car",
      title: "Your booking is cancelled",
      text: `${carOf(booking)}, ${datesOf(booking)}.`,
      link: "/bookings",
    }),
    notifyAdmins({
      type: "car",
      title: "Booking cancelled by the customer",
      text: `${customer.name}, ${carOf(booking)}, ${datesOf(booking)}`,
      link: `/admin/bookings/${booking._id}`,
    }),
  ]);
});

export const paymentReceived = safe(async (booking, paise) => {
  await notifyUser(idOf(booking.userId), {
    type: "payment",
    title: "Payment received",
    text: `We received ${rupees(paise)} for ${carOf(booking)}. Thank you.`,
    link: "/bookings",
  });
});

async function accountOf(driver) {
  if (!idOf(driver)) {
    return null;
  }
  const found = await Driver.findById(idOf(driver)).select("userId").lean();
  return found?.userId;
}

export const driverChosen = safe(async (booking, driver) => {
  await notifyUser(await accountOf(driver), {
    type: "driver",
    title: "You have a new job",
    text: `${carOf(booking)}, ${datesOf(booking)}. Open it to see the pickup.`,
    link: "/driver/jobs",
  });
});
export const jobsWithoutDriver = safe(async (driver, count) => {
  let title = `${count} bookings need a new driver`;
  if (count === 1) {
    title = "A booking needs a new driver";
  }
  await notifyAdmins({
    type: "driver",
    title,
    text: `${driver.name} cannot take trips any more.`,
    link: "/admin/bookings?status=waiting",
  });
});
export const customerGotDriver = safe(async (booking, first) => {
  let title = "You have a new driver";
  if (first) {
    title = "Your booking is confirmed";
  }
  await notifyUser(idOf(booking.userId), {
    type: "car",
    title,
    text: `${booking.driverId.name} will drive you. ${carOf(booking)}, ${datesOf(booking)}.`,
    link: "/bookings",
  });
});
export const tripStarted = safe(async (booking) => {
  await notifyUser(idOf(booking.userId), {
    type: "car",
    title: "Your driver has started",
    text: `${booking.driverId?.name || "Your driver"} is on duty with ${carOf(booking)}. Add your own photo of the car meter, it is your proof.`,
    link: "/bookings",
  });
});
function billText(booking) {
  if (booking.pricingType === "perKm") {
    return ` ${booking.actualKm} km, bill ${rupees(booking.finalPaise)}.`;
  }
  return "";
}
export const finishAsked = safe(async (booking) => {
  const name = booking.driverId?.name || "Your driver";
  await Promise.all([
    notifyUser(idOf(booking.userId), {
      type: "car",
      title: "Is your trip finished?",
      text: `${name} says yes. ${carOf(booking)}, ${datesOf(booking)}.${billText(booking)} Please agree or say no.`,
      link: "/bookings",
    }),
    notifyAdmins({
      type: "car",
      title: "Trip finished? Please agree",
      text: `${name}, ${carOf(booking)}, ${datesOf(booking)}.${billText(booking)}`,
      link: `/admin/bookings/${booking._id}`,
    }),
  ]);
});
export const finishRefused = safe(async (booking, byAdmin) => {
  let why = "";
  if (booking.finishNote) {
    why = ` "${short(booking.finishNote)}"`;
  }
  const what = `${carOf(booking)}, ${datesOf(booking)}.${why}`;

  let who = "The customer";
  if (byAdmin) {
    who = "The office";
  }
  const toDriver = notifyUser(await accountOf(booking.driverId), {
    type: "driver",
    title: `${who} says the trip is not finished`,
    text: what,
    link: "/driver",
  });

  let toOther;
  if (byAdmin) {
    toOther = notifyUser(idOf(booking.userId), {
      type: "car",
      title: "Your trip is still open",
      text: `Our office checks something first. ${what}`,
      link: "/bookings",
    });
  } else {
    toOther = notifyAdmins({
      type: "car",
      title: "The customer does not agree",
      text: what,
      link: `/admin/bookings/${booking._id}`,
    });
  }

  await Promise.all([toDriver, toOther]);
});
export const billChanged = safe(async (booking) => {
  await notifyUser(idOf(booking.userId), {
    type: "car",
    title: "Your bill was corrected",
    text: `${carOf(booking)}.${billText(booking)} Please agree or say no.`,
    link: "/bookings",
  });
});
export const tripFinished = safe(async (booking) => {
  await notifyUser(await accountOf(booking.driverId), {
    type: "driver",
    title: "Your trip is completed",
    text: `${carOf(booking)}, ${datesOf(booking)}. Good work!`,
    link: "/driver/jobs",
  });
  await notifyAdmins({
    type: "car",
    title: "Trip completed",
    text: `${carOf(booking)}, ${datesOf(booking)}.${billText(booking)} Check the payment.`,
    link: `/admin/bookings/${booking._id}`,
  });
});
export const customerPhotoWanted = safe(async (booking) => {
  await notifyUser(idOf(booking.userId), {
    type: "car",
    title: "Take a photo of the car meter",
    text: `${booking.driverId?.name || "Your driver"} sent a photo. We need yours too, then your ride can start.`,
    link: "/bookings",
  });
});
export const startToCheck = safe(async (booking) => {
  await notifyAdmins({
    type: "car",
    title: "Check the start photos",
    text: `${carOf(booking)}: the driver and the customer both sent the meter. They wait for your OK.`,
    link: `/admin/bookings/${booking._id}`,
  });
});
export const startAllowed = safe(async (booking) => {
  await Promise.all([
    notifyUser(await accountOf(booking.driverId), {
      type: "driver",
      title: "You can start now",
      text: `The office checked both photos. Clock in and drive safe. ${carOf(booking)}.`,
      link: "/driver",
    }),
    notifyUser(idOf(booking.userId), {
      type: "car",
      title: "Your photos are fine",
      text: "Our office checked both meter photos. Your ride can start.",
      link: "/bookings",
    }),
  ]);
});
export const startRefused = safe(async (booking, who) => {
  const say = {
    type: "car",
    title: "Please send the meter photo again",
    text: `${carOf(booking)}. ${short(booking.startNote || "The photo or the number is not right.")}`,
  };

  const sends = [];
  if (who.includes("driver")) {
    sends.push(notifyUser(await accountOf(booking.driverId), { ...say, link: "/driver" }));
  }
  if (who.includes("customer")) {
    sends.push(notifyUser(idOf(booking.userId), { ...say, link: "/bookings" }));
  }
  await Promise.all(sends);
});
export const bothAgreed = safe(async (booking) => {
  await Promise.all([
    notifyUser(await accountOf(booking.driverId), {
      type: "driver",
      title: "Everybody agrees. How is the car?",
      text: `Look at ${carOf(booking)} and tell us if there is a problem. Then bring it back to the office.`,
      link: "/driver",
    }),
    notifyUser(idOf(booking.userId), {
      type: "car",
      title: "Your trip is finished",
      text: `Now ${carOf(booking)} comes back to our office. One of you can come along to pay.${billText(booking)}`,
      link: "/bookings",
    }),
    notifyAdmins({
      type: "car",
      title: "A car comes back",
      text: `${carOf(booking)}. The customer and you agreed. Take the car, the money and the key.`,
      link: `/admin/bookings/${booking._id}`,
    }),
  ]);
});
export const carChecked = safe(async (booking) => {
  const { ok, note } = booking.carCheck;
  let problem = "No problem with the car.";
  if (!ok) {
    problem = `Problem: ${short(note)}`;
  }
  const what = `${carOf(booking)}. ${problem}`;

  const sends = [
    notifyUser(idOf(booking.userId), {
      type: "car",
      title: "Do you agree how the car is?",
      text: `${what} Please agree or say no.`,
      link: "/bookings",
    }),
  ];
  if (!ok) {
    sends.push(
      notifyAdmins({
        type: "car",
        title: "The driver found a problem",
        text: what,
        link: `/admin/bookings/${booking._id}`,
      })
    );
  }
  await Promise.all(sends);
});
export const carAnswered = safe(async (booking) => {
  const { agree, note } = booking.carAnswer;
  if (agree) {
    return;
  }
  const what = `${carOf(booking)}. "${short(note)}"`;
  await Promise.all([
    notifyAdmins({
      type: "car",
      title: "The customer does not agree about the car",
      text: what,
      link: `/admin/bookings/${booking._id}`,
    }),
    notifyUser(await accountOf(booking.driverId), {
      type: "driver",
      title: "The customer does not agree about the car",
      text: what,
      link: "/driver",
    }),
  ]);
});
export const papersFine = safe(async (booking) => {
  await notifyUser(idOf(booking.userId), {
    type: "car",
    title: "Your booking is confirmed",
    text: `Your licence and ID are fine. We bring ${carOf(booking)} to you on ${day(booking.startDate)}.`,
    link: "/bookings",
  });
});
export const papersRefused = safe(async (booking, what, why) => {
  await notifyUser(idOf(booking.userId), {
    type: "car",
    title: `Please send your ${what} again`,
    text: `${carOf(booking)}. ${short(why)}`,
    link: "/bookings",
  });
});
export const papersCame = safe(async (booking, what) => {
  await notifyAdmins({
    type: "car",
    title: "New photo to check",
    text: `${booking.userId?.name || "The customer"} sent the ${what} again. ${carOf(booking)}.`,
    link: `/admin/bookings/${booking._id}`,
  });
});
export const bringerChosen = safe(async (booking) => {
  await Promise.all([
    notifyUser(await accountOf(booking.deliverId), {
      type: "driver",
      title: "Bring a car to a customer",
      text: `${carOf(booking)}, ${day(booking.startDate)}. ${short(booking.pickupAddress)}`,
      link: "/driver/jobs",
    }),
    notifyUser(idOf(booking.userId), {
      type: "car",
      title: `${booking.deliverId?.name || "Our driver"} brings your car`,
      text: `${carOf(booking)}, ${day(booking.startDate)}. Share your location on that day, so we find you easily.`,
      link: "/bookings",
    }),
  ]);
});
export const carGiven = safe(async (booking, by) => {
  const sends = [
    notifyUser(idOf(booking.userId), {
      type: "car",
      title: "Drive safe!",
      text: `${carOf(booking)} is yours until ${day(booking.endDate)}. The meter shows ${booking.startOdometer} km. Not right? Call us now.`,
      link: "/bookings",
    }),
  ];
  if (by !== "admin") {
    sends.push(
      notifyAdmins({
        type: "car",
        title: "The customer has the car",
        text: `${carOf(booking)}, start meter ${booking.startOdometer} km. Look at the photo.`,
        link: `/admin/bookings/${booking._id}`,
      })
    );
  }
  if (by !== "driver") {
    sends.push(
      notifyUser(await accountOf(booking.deliverId), {
        type: "driver",
        title: "The car is handed over",
        text: `${carOf(booking)}. Your job is done, thank you.`,
        link: "/driver/jobs",
      })
    );
  }
  await Promise.all(sends);
});
export const carOnTheWayBack = safe(async (booking) => {
  await notifyAdmins({
    type: "car",
    title: "A self drive car comes back",
    text: `${booking.userId?.name || "The customer"} brings ${carOf(booking)}. Check the car and the meter.`,
    link: `/admin/bookings/${booking._id}`,
  });
});
export const carBackChecked = safe(async (booking) => {
  const { ok, note } = booking.carCheck;

  let title = "The car is back, thank you";
  let ending = "Your bill is ready when everything is paid.";
  if (!ok && !booking.carAnswer?.agree) {
    title = "Do you agree how the car is?";
    ending = `Problem: ${short(note)}. Please agree or say no.`;
  }

  await notifyUser(idOf(booking.userId), {
    type: "car",
    title,
    text: `${carOf(booking)}, meter ${booking.endOdometer} km.${billText(booking)} ${ending}`,
    link: "/bookings",
  });
});
export const locationShared = safe(async (booking, who) => {
  if (who === "customer") {
    if (!ourPerson(booking)) {
      return;
    }
    return notifyUser(await accountOf(ourPerson(booking)), {
      type: "driver",
      title: "Your customer shared the location",
      text: "Open the job to see the way.",
      link: "/driver",
    });
  }

  let title = "Your driver is on the way";
  if (stepped(booking)) {
    title = "Your car is on the way";
  }
  await notifyUser(idOf(booking.userId), {
    type: "car",
    title,
    text: "See where your driver is, and share where you are.",
    link: "/bookings",
  });
});
export const driverIsHere = safe(async (booking) => {
  let title = "Your driver is here";
  let text = "Your driver waits at the pickup place.";
  if (stepped(booking)) {
    title = "Your car is here";
    text = "Look at the car together, then take a photo of the car meter.";
  }
  await notifyUser(idOf(booking.userId), { type: "car", title, text, link: "/bookings" });
});
const helpWords = {
  breakdown: "The car broke down",
  accident: "Accident",
  late: "Running late",
  other: "Needs help",
};
export const helpAsked = safe(async (booking, help, user) => {
  let note = "";
  if (help.text) {
    note = ` "${short(help.text)}"`;
  }
  await notifyAdmins({
    type: "car",
    title: `HELP: ${helpWords[help.kind]}`,
    text: `${user.name} (${help.by}), ${carOf(booking)}.${note}`,
    link: `/admin/bookings/${booking._id}`,
  });
  if (help.kind !== "late") {
    return;
  }

  if (help.by === "driver") {
    let text = "Your driver comes a little later.";
    if (help.text) {
      text = short(help.text);
    }
    await notifyUser(idOf(booking.userId), {
      type: "car",
      title: "Your driver is running late",
      text,
      link: "/bookings",
    });
  } else if (!(stepped(booking) && booking.tripStartedAt)) {
    let text = "Your customer comes a little later.";
    if (help.text) {
      text = short(help.text);
    }
    await notifyUser(await accountOf(ourPerson(booking)), {
      type: "driver",
      title: "Your customer is running late",
      text,
      link: "/driver",
    });
  }
});
export const helpSolved = safe(async (help) => {
  let text = "It is marked as solved. Press Help again if you still need us.";
  if (help.answer) {
    text = short(help.answer);
  }
  let link = "/bookings";
  if (help.by === "driver") {
    link = "/driver";
  }
  await notifyUser(help.userId, {
    type: "car",
    title: "Our office answered your call for help",
    text,
    link,
  });
});
const fuelNames = { petrol: "petrol", diesel: "diesel", cng: "CNG", electric: "charging" };
export const fuelAdded = safe(async (booking, bill, { other, both, same }) => {
  const link = `/admin/bookings/${booking._id}`;

  // Ask other
  if (both && !other) {
    let userId;
    let page = "/driver";
    if (bill.by === "driver") {
      userId = idOf(booking.userId);
      page = "/bookings";
    } else {
      userId = await accountOf(booking.driverId);
    }
    return notifyUser(userId, {
      type: "payment",
      title: "Please send the fuel bill too",
      text: `The ${bill.by} sent a fuel bill. Take a photo of the same bill and write the amount.`,
      link: page,
    });
  }

  if (other) {
    function say(by) {
      const found = [bill, other].find((f) => f.by === by);
      return `${rupees(found.amountPaise)} ${fuelNames[found.fuel]}`;
    }
    let title = "Fuel bill: NOT the same";
    if (same) {
      title = "Fuel bill: both are the same";
    }
    return notifyAdmins({
      type: "payment",
      title,
      text: `Customer ${say("customer")}, driver ${say("driver")}. ${carOf(booking)}.`,
      link,
    });
  }

  await notifyAdmins({
    type: "payment",
    title: "Fuel bill to check",
    text: `${booking.userId?.name || "The customer"} paid ${rupees(bill.amountPaise)} for ${fuelNames[bill.fuel]}. ${carOf(booking)}.`,
    link,
  });
});
const paidBack = {
  rent: "It is cut from your rent.",
  cash: "You get the money back in cash.",
  online: "You get the money back online.",
  salary: "It is added to your salary.",
};

export const fuelAnswered = safe(async (booking, bill) => {
  let wrote = "";
  if (bill.wrotePaise) {
    wrote = ` (you wrote ${rupees(bill.wrotePaise)})`;
  }
  const what = `${rupees(bill.amountPaise)}${wrote} for ${fuelNames[bill.fuel]}`;

  const how = paidBack[bill.settle];
  let title = "Your fuel bill was not accepted";
  let ending = how;
  if (how) {
    title = "Your fuel bill is accepted";
  } else if (bill.answer) {
    ending = short(bill.answer);
  } else {
    ending = "Please call our office.";
  }

  let userId = idOf(booking.userId);
  let link = "/bookings";
  if (bill.by === "driver") {
    userId = await accountOf(bill.driverId);
    link = "/driver";
  }

  await notifyUser(userId, { type: "payment", title, text: `${what}. ${ending}`, link });
});
function photoOf(p) {
  if (p.what === "fuel") {
    return `fuel bill of ${rupees(p.amountPaise)}`;
  }
  return `meter at ${p.km} km`;
}
export const photoWanted = safe(async (booking, p) => {
  let userId = idOf(booking.userId);
  let link = "/bookings";
  if (p.by === "driver") {
    userId = await accountOf(p.driverId || ourPerson(booking));
    link = "/driver";
    if (booking.status === "completed" || stepped(booking)) {
      link = "/driver/jobs";
    }
  }
  await notifyUser(userId, {
    type: "car",
    title: "Please take a clearer photo",
    text: `We cannot read the photo of the ${photoOf(p)}.`,
    link,
  });
});
export const photoCame = safe(async (booking, p) => {
  await notifyAdmins({
    type: "car",
    title: "The new photo is here",
    text: `${carOf(booking)}, ${photoOf(p)}.`,
    link: `/admin/bookings/${booking._id}`,
  });
});
export const proofWrong = safe(async (booking, what) => {
  await notifyAdmins({
    type: "car",
    title: "The proof does not match",
    text: `${carOf(booking)}. ${what}`,
    link: `/admin/bookings/${booking._id}`,
  });
});
export const meterProblem = safe(async (booking) => {
  await notifyAdmins({
    type: "car",
    title: "Please end this trip yourself",
    text: `${carOf(booking)}: the driver finished, but the meter numbers do not fit together.`,
    link: `/admin/bookings/${booking._id}`,
  });
});
export const driverJobGone = safe(async (booking, driver) => {
  let title = "A job was taken off your list";
  if (booking.status === "cancelled") {
    title = "A job was cancelled";
  }
  await notifyUser(await accountOf(driver), {
    type: "driver",
    title,
    text: `${carOf(booking)}, ${datesOf(booking)}. You do not need to go.`,
    link: "/driver/jobs",
  });
});
export const driverRated = safe(async (booking) => {
  const { stars, comment } = booking.driverRating;
  let text = `${carOf(booking)}, ${datesOf(booking)}`;
  if (comment) {
    text = short(comment);
  }
  await notifyUser(await accountOf(booking.driverId), {
    type: "review",
    title: `A customer gave you ${stars} of 5 stars`,
    text,
    link: "/driver/me",
  });
});
export const payChanged = safe(async (driver) => {
  let paise = driver.payPerKmPaise;
  let unit = "km";
  if (driver.payType === "perDay") {
    paise = driver.payPerDayPaise;
    unit = "day";
  }
  await notifyUser(idOf(driver.userId), {
    type: "payment",
    title: "Your pay has changed",
    text: `You now get ₹${(paise / 100).toLocaleString("en-IN")} for each ${unit}. It counts from your next clock in.`,
    link: "/driver/work",
  });
});
export const salaryPaid = safe(async (driver, paise) => {
  await notifyUser(idOf(driver.userId), {
    type: "payment",
    title: "Salary paid",
    text: `You received ${rupees(paise)}.`,
    link: "/driver/work",
  });
});

export const tripBooked = safe(async (booking, trip) => {
  await Promise.all([
    notifyUser(booking.user, {
      type: "trip",
      title: "Your seats are reserved",
      text: `${trip.title}, ${day(trip.startDate)}, ${seats(booking.members)}. We will confirm soon.`,
      link: `/trips/${trip._id}`,
    }),
    notifyAdmins({
      type: "trip",
      title: "New trip booking",
      text: `${booking.name} booked ${seats(booking.members)} on ${trip.title}`,
      link: "/admin/trip-bookings?status=pending",
    }),
  ]);
});

export const tripStatusChanged = safe(async (booking, trip) => {
  let title = "Your trip booking was cancelled";
  if (booking.status === "confirmed") {
    title = "Your trip is confirmed";
  }
  await notifyUser(await ownerOf(booking), {
    type: "trip",
    title,
    text: `${trip.title}, ${day(trip.startDate)}, ${seats(booking.members)}.`,
    link: `/trips/${trip._id}`,
  });
});

export const weddingAsked = safe(async (booking) => {
  await Promise.all([
    notifyUser(booking.user, {
      type: "wedding",
      title: "We got your wedding request",
      text: `${booking.package}, ${day(booking.date)} in ${booking.city}. We will contact you with the final price.`,
      link: `/${booking.kind}`,
    }),
    notifyAdmins({
      type: "wedding",
      title: `New ${weddingName(booking)} request`,
      text: `${booking.name}, ${booking.package}, ${day(booking.date)} in ${booking.city}`,
      link: `/admin/weddings/${booking._id}`,
    }),
  ]);
});

export const weddingStatusChanged = safe(async (booking) => {
  let title = "Your wedding booking was cancelled";
  if (booking.status === "confirmed") {
    title = "Your wedding booking is confirmed";
  }
  await notifyUser(await ownerOf(booking), {
    type: "wedding",
    title,
    text: `${booking.package}, ${day(booking.date)} in ${booking.city}.`,
    link: `/${booking.kind}`,
  });
});

export const messageSent = safe(async (message) => {
  await notifyAdmins({
    type: "message",
    title: `New message from ${message.name}`,
    text: short(message.message),
    link: `/admin/messages?open=${message._id}`,
  });
});
export const customerAnswered = safe(async (message, text) => {
  await notifyAdmins({
    type: "message",
    title: `${message.name} answered`,
    text: short(text),
    link: `/admin/messages?open=${message._id}`,
  });
});
export const adminAnswered = safe(async (message, text) => {
  await notifyUser(await ownerOf(message), {
    type: "message",
    title: "GoCruze answered your message",
    text: short(text),
    link: `/messages?open=${message._id}`,
  });
});

const papers = { licence: "driving licence", idProof: "ID proof" };
export const documentUploaded = safe(async (document, user) => {
  await notifyAdmins({
    type: "document",
    title: "New document to check",
    text: `${user.name} uploaded a ${papers[document.kind] || "document"}`,
    link: "/admin/documents?status=pending",
  });
});
export const documentChecked = safe(async (document) => {
  if (document.ownerType !== "driver") {
    return;
  }
  const name = papers[document.kind] || "document";
  let title = `Your ${name} was not accepted`;
  let text = `${document.rejectReason} Please upload it again.`;
  if (document.reviewStatus === "verified") {
    title = `Your ${name} is approved`;
    text = "Nothing more to do.";
  }
  await notifyUser(document.uploadedBy, { type: "document", title, text, link: "/drive" });
});
export const driverApplied = safe(async (driver) => {
  await notifyAdmins({
    type: "driver",
    title: "New driver application",
    text: `${driver.name} wants to drive with us`,
    link: `/admin/drivers/${driver._id}`,
  });
});
export const driverChecked = safe(async (driver) => {
  let title = "Your driver application was not accepted";
  let text = driver.rejectReason;
  if (driver.verification === "verified") {
    title = "You are approved as a driver";
    text = "Welcome to the team.";
  }
  await notifyUser(idOf(driver.userId), { type: "driver", title, text, link: "/drive" });
});
export const reviewWritten = safe(async (review, user) => {
  let comment = "";
  if (review.comment) {
    comment = `: ${short(review.comment)}`;
  }
  await notifyAdmins({
    type: "review",
    title: `New review, ${review.rating} of 5 stars`,
    text: `${user.name}${comment}`,
    link: "/admin/reviews",
  });
});
