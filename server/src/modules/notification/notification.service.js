import { ROLES } from "../../config/roles.js";
import { ApiError } from "../../utils/ApiError.js";
import { User } from "../user/user.model.js";
import { Notification, PushDevice } from "./notification.model.js";
import { tellUsers } from "../../live.js";
import { pushTo } from "./notification.push.js";

async function sendOne(user, note) {
  try {
    const saved = await Notification.create({
      ...note,
      title: note.title.slice(0, 120),
      text: (note.text || "").slice(0, 300),
      user,
    });
    tellUsers([user], { type: saved.type, title: saved.title });
    await pushTo([user], { ...note, text: saved.text, id: String(saved._id) });
  } catch (error) {
    // Already sent
    if (error.code !== 11000) {
      console.error("Notification failed:", error.message);
    }
  }
}

async function send(userIds, note) {
  await Promise.all(userIds.map((user) => sendOne(user, note)));
}

export async function notifyUser(userId, note) {
  if (userId) {
    await send([userId], note);
  }
}

export async function notifyAdmins(note, except) {
  try {
    const filter = { role: ROLES.ADMIN, isActive: true };
    if (except) {
      filter._id = { $ne: except };
    }
    const admins = await User.find(filter).select("_id").lean();
    const ids = admins.map((admin) => admin._id);
    await send(ids, note);
  } catch (error) {
    console.error("Notification failed:", error.message);
  }
}

export async function ownerOf(record) {
  if (record.user) {
    return record.user;
  }
  const account = await User.findOne({ email: record.email, isEmailVerified: true })
    .select("_id")
    .lean()
    .catch(() => null);
  return account?._id || null;
}

function peopleFilter(to, email) {
  if (to === "one") {
    return { email };
  }
  let role = { $in: [ROLES.USER, ROLES.DRIVER] };
  if (to === "drivers") {
    role = ROLES.DRIVER;
  } else if (to === "customers") {
    role = ROLES.USER;
  }
  return { isActive: true, role };
}

export async function sendFromAdmin({ to, email, title, text, link }) {
  const people = await User.find(peopleFilter(to, email)).select("_id").lean();
  if (!people.length) {
    let message = "There is nobody to send this to";
    if (to === "one") {
      message = "No account has this email";
    }
    throw new ApiError(404, message);
  }

  const ids = people.map((person) => person._id);
  const note = { type: "info", title, text, link };
  await Notification.insertMany(ids.map((user) => ({ ...note, user })));
  tellUsers(ids, { type: note.type, title });

  const devices = await PushDevice.countDocuments({ user: { $in: ids } });
  pushTo(ids, note).catch((error) => console.error("Push failed:", error.message));
  return { people: ids.length, devices };
}

export async function list(userId) {
  const [items, unread] = await Promise.all([
    Notification.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(30)
      .select("type title text link read createdAt")
      .lean(),
    Notification.countDocuments({ user: userId, read: false }),
  ]);
  return { items, unread };
}
export function readOne(userId, id) {
  return Notification.updateOne({ _id: id, user: userId }, { read: true });
}
export function readAll(userId) {
  return Notification.updateMany({ user: userId, read: false }, { read: true });
}

export function saveDevice(userId, { endpoint, keys }) {
  return PushDevice.findOneAndUpdate({ endpoint }, { user: userId, keys }, { upsert: true });
}
export function removeDevice(userId, endpoint) {
  return PushDevice.deleteOne({ user: userId, endpoint });
}
