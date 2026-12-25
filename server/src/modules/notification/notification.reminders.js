import { Booking } from "../booking/booking.model.js";
import { bringFilter, papersFilter, stepped, waitingFilter } from "../booking/booking.state.js";
import { Trip } from "../trip/trip.model.js";
import { TripBooking } from "../trip/tripbooking.model.js";
import { Wedding } from "../wedding/wedding.model.js";
import { Document } from "../document/document.model.js";
import { Driver } from "../driver/driver.model.js";
import { Shift } from "../work/work.model.js";
import { Message } from "../message/message.model.js";
import { notifyAdmins, notifyUser, ownerOf } from "./notification.service.js";

const DAY = 86400000;
const INDIA = 5.5 * 3600000;
function clock(time) {
  return new Date(`2000-01-01T${time}:00Z`).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });
}
function words(n, one, many) {
  if (n === 1) {
    return `${n} ${one}`;
  }
  return `${n} ${many}`;
}

const carName = { path: "carId", select: "displayName" };
const driverAccount = { path: "driverId", select: "userId" };
const confirmed = { status: "confirmed" };

function findBookings(filter, populate = carName) {
  return Booking.find(filter).populate(populate).lean();
}

function pickupNote(b) {
  if (stepped(b)) {
    return "We bring it to you. Keep your driving licence ready.";
  }
  if (b.drivingOption === "driver") {
    return "Your driver picks you up.";
  }
  return "Bring your driving licence and photo ID.";
}

async function remindCustomers({ today, tomorrow, date }) {
  for (const b of await findBookings({ ...confirmed, startDate: tomorrow })) {
    await notifyUser(b.userId, {
      type: "car",
      title: "Your pickup is tomorrow",
      text: `${b.carId?.displayName || "Your car"} at ${clock(b.pickupTime)}. ${pickupNote(b)}`,
      link: "/bookings",
      key: `pickup-${b._id}-${date}`,
    });
  }

  for (const b of await findBookings({ ...confirmed, endDate: today, returnedOn: null })) {
    await notifyUser(b.userId, {
      type: "car",
      title: "Your trip ends today",
      text: `Please return ${b.carId?.displayName || "the car"} today. Late days cost extra.`,
      link: "/bookings",
      key: `return-${b._id}-${date}`,
    });
  }

  const startsToday = await findBookings({
    ...confirmed,
    $or: [{ drivingOption: "driver" }, { papersOkAt: { $ne: null } }],
    startDate: today,
    tripStartedAt: null,
  });
  for (const b of startsToday) {
    let note = "You can share your location, so your driver finds you easily.";
    if (b.shareLocation) {
      note = "Open this, so your driver sees where you are.";
    }
    await notifyUser(b.userId, {
      type: "car",
      title: "Your trip is today",
      text: `${b.carId?.displayName || "Your car"} at ${clock(b.pickupTime)}. ${note}`,
      link: "/bookings",
      key: `today-${b._id}-${date}`,
    });
  }

  const waitingAnswer = await findBookings({
    ...confirmed,
    finishAskedAt: { $lt: today },
    finishByCustomer: null,
  });
  for (const b of waitingAnswer) {
    await notifyUser(b.userId, {
      type: "car",
      title: "Is your trip finished?",
      text: `${b.carId?.displayName || "Your trip"}: please agree or say no.`,
      link: "/bookings",
      key: `agree-${b._id}-${date}`,
    });
  }
}

async function remindOffice({ tomorrow, date }) {
  for (const b of await findBookings({ ...waitingFilter(), startDate: { $lte: tomorrow } })) {
    let when = "goes out tomorrow";
    if (b.startDate < tomorrow) {
      when = "should be on the road now";
    }
    await notifyAdmins({
      type: "driver",
      title: "A trip has no driver yet",
      text: `${b.carId?.displayName || "A car"} ${when}. Choose a driver.`,
      link: `/admin/bookings/${b._id}`,
      key: `nodriver-${b._id}-${date}`,
    });
  }

  const jobs = [
    [papersFilter(), "Papers not checked yet", "Check the licence and the ID.", "papers"],
    [bringFilter(), "Nobody brings this car yet", "Choose who brings it to the customer.", "bring"],
  ];
  for (const [filter, title, what, key] of jobs) {
    for (const b of await findBookings({ ...filter, startDate: { $lte: tomorrow } })) {
      let when = "goes out tomorrow";
      if (b.startDate < tomorrow) {
        when = "should be with the customer now";
      }
      await notifyAdmins({
        type: "car",
        title,
        text: `${b.carId?.displayName || "A car"} ${when}. ${what}`,
        link: `/admin/bookings/${b._id}`,
        key: `${key}-${b._id}-${date}`,
      });
    }
  }
}

async function remindDrivers({ today, tomorrow, date }) {
  const jobs = await findBookings({ ...confirmed, startDate: tomorrow, driverId: { $ne: null } }, [
    carName,
    driverAccount,
  ]);
  for (const b of jobs) {
    await notifyUser(b.driverId?.userId, {
      type: "driver",
      title: "You have a job tomorrow",
      text: `${b.carId?.displayName || "The car"} at ${clock(b.pickupTime)}. ${b.pickupAddress}`,
      link: "/driver/jobs",
      key: `job-${b._id}-${date}`,
    });
  }

  const deliveries = await findBookings(
    { ...confirmed, startDate: tomorrow, deliverId: { $ne: null }, tripStartedAt: null },
    [carName, { path: "deliverId", select: "userId" }]
  );
  for (const b of deliveries) {
    await notifyUser(b.deliverId?.userId, {
      type: "driver",
      title: "You bring a car tomorrow",
      text: `${b.carId?.displayName || "The car"} at ${clock(b.pickupTime)}. ${b.pickupAddress}`,
      link: "/driver/jobs",
      key: `bring-${b._id}-${date}`,
    });
  }

  const unfinished = await findBookings(
    {
      ...confirmed,
      endDate: { $lt: today },
      driverId: { $ne: null },
      startedByDriver: true,
      finishAskedAt: null,
    },
    [carName, driverAccount]
  );
  for (const b of unfinished) {
    await notifyUser(b.driverId?.userId, {
      type: "driver",
      title: "Is this trip finished?",
      text: `The dates of ${b.carId?.displayName || "your job"} are over. Press "The trip is finished".`,
      link: "/driver",
      key: `finish-${b._id}-${date}`,
    });
  }

  const openShifts = await Shift.find({ open: true, date: { $lt: today } })
    .populate(driverAccount)
    .lean();
  for (const shift of openShifts) {
    await notifyUser(shift.driverId?.userId, {
      type: "driver",
      title: "Did you forget to clock out?",
      text: "Your clock still runs since yesterday or earlier.",
      link: "/driver",
      key: `clock-${shift._id}-${date}`,
    });
  }
}

async function remindTripsAndWeddings({ tomorrow, after, date }) {
  const trips = await Trip.find({ startDate: { $gte: tomorrow, $lt: after } }).lean();
  for (const trip of trips) {
    for (const b of await TripBooking.find({ ...confirmed, trip: trip._id }).lean()) {
      await notifyUser(await ownerOf(b), {
        type: "trip",
        title: "Your trip starts tomorrow",
        text: `${trip.title}. Pack your bags, we are ready for you.`,
        link: `/trips/${trip._id}`,
        key: `trip-${b._id}-${date}`,
      });
    }
  }

  for (const w of await Wedding.find({ ...confirmed, date: tomorrow }).lean()) {
    await notifyUser(await ownerOf(w), {
      type: "wedding",
      title: "Your big day is tomorrow",
      text: `${w.package} in ${w.city} is ready for you.`,
      link: `/${w.kind}`,
      key: `wedding-${w._id}-${date}`,
    });
    await notifyAdmins({
      type: "wedding",
      title: "Wedding tomorrow",
      text: `${w.name}, ${w.package}, ${w.place}, ${w.city}`,
      link: `/admin/weddings/${w._id}`,
      key: `wedding-team-${w._id}-${date}`,
    });
  }
}

// Daily summary
async function sendSummary({ today, date }) {
  const notUser = { ownerType: { $ne: "user" } };
  const [
    out,
    back,
    late,
    noDriver,
    toCheck,
    toBring,
    toAgree,
    tripWait,
    weddingWait,
    papers,
    drivers,
    messages,
  ] = await Promise.all([
    Booking.countDocuments({ ...confirmed, startDate: today }),
    Booking.countDocuments({ ...confirmed, endDate: today }),
    Booking.countDocuments({ ...confirmed, endDate: { $lt: today } }),
    Booking.countDocuments(waitingFilter()),
    Booking.countDocuments(papersFilter()),
    Booking.countDocuments(bringFilter()),
    Booking.countDocuments({ ...confirmed, finishAskedAt: { $ne: null }, agreedAt: null }),
    TripBooking.countDocuments({ status: "pending" }),
    Wedding.countDocuments({ status: "pending" }),
    Document.countDocuments({ reviewStatus: "pending", ...notUser }),
    Driver.countDocuments({ verification: "pending" }),
    Message.countDocuments({ status: "new" }),
  ]);

  const toConfirm = tripWait + weddingWait;
  const toReview = papers + drivers;
  const counts = [
    [out, "car goes out", "cars go out"],
    [back, "car comes back", "cars come back"],
    [late, "car is late", "cars are late"],
    [noDriver, "booking needs a driver", "bookings need a driver"],
    [toCheck, "self drive with papers to check", "self drives with papers to check"],
    [toBring, "car nobody brings yet", "cars nobody brings yet"],
    [toAgree, "finished trip to agree to", "finished trips to agree to"],
    [toConfirm, "booking to confirm", "bookings to confirm"],
    [toReview, "paper or driver to check", "papers and drivers to check"],
    [messages, "message to answer", "messages to answer"],
  ];

  const parts = [];
  for (const [count, one, many] of counts) {
    if (count) {
      parts.push(words(count, one, many));
    }
  }
  if (parts.length) {
    await notifyAdmins({
      type: "info",
      title: "Today at GoCruze",
      text: `${parts.join(", ")}.`,
      link: "/admin",
      key: `morning-${date}`,
    });
  }
}

export async function sendReminders(now = new Date()) {
  const india = new Date(now.getTime() + INDIA);
  const hour = india.getUTCHours();
  // Daytime only
  if (hour < 9 || hour >= 20) {
    return;
  }

  const date = india.toISOString().slice(0, 10);
  const today = new Date(`${date}T00:00:00.000Z`);
  const tomorrow = new Date(today.getTime() + DAY);
  const after = new Date(today.getTime() + 2 * DAY);
  const days = { date, today, tomorrow, after };

  await remindCustomers(days);
  await remindOffice(days);
  await remindDrivers(days);
  await remindTripsAndWeddings(days);
  await sendSummary(days);
}

export function startReminders() {
  const run = () =>
    sendReminders().catch((error) => console.error("Reminders failed:", error.message));
  setTimeout(run, 20000).unref();
  setInterval(run, 60 * 60 * 1000).unref();
}
