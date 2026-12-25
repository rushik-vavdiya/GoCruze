import { ApiError } from "../../utils/ApiError.js";
import { sendMail } from "../../config/mailer.js";
import { Message } from "./message.model.js";
import { replyMail } from "./message.emails.js";
import * as events from "../notification/notification.events.js";
import { readSort, searchRegex } from "../../utils/paginate.js";

const populateReplies = { path: "replies.sentBy", select: "name" };

async function findMessage(id) {
  const message = await Message.findById(id);
  if (!message) {
    throw new ApiError(404, "Message not found");
  }
  return message;
}

export async function create(data, user) {
  const message = await Message.create({ ...data, user: user?._id, lastAt: new Date() });
  events.messageSent(message);
  return message;
}

function ownedBy(user) {
  const choices = [{ user: user._id }];
  if (user.isEmailVerified) {
    choices.push({ user: null, email: user.email });
  }
  return { $or: choices };
}
const mineFields = "topic message replies status seen createdAt lastAt";
function replyForCustomer({ _id, body, fromCustomer, sentAt }) {
  return { _id, body, fromCustomer: !!fromCustomer, sentAt };
}

function forCustomer(message) {
  return {
    ...message,
    seen: message.seen !== false,
    replies: message.replies.map(replyForCustomer),
  };
}

export async function listMine(user) {
  const items = await Message.find(ownedBy(user))
    .sort({ lastAt: -1, createdAt: -1 })
    .limit(50)
    .select(mineFields)
    .lean();
  return { items: items.map(forCustomer) };
}

async function findMine(user, id) {
  const message = await Message.findOne({ _id: id, ...ownedBy(user) });
  if (!message) {
    throw new ApiError(404, "Message not found");
  }
  return message;
}

export async function openMine(user, id) {
  const message = await findMine(user, id);
  if (!message.seen) {
    message.seen = true;
    await message.save();
  }
  return forCustomer(message.toObject());
}

export async function answer(user, id, body) {
  const message = await findMine(user, id);
  if (message.replies.length >= 200) {
    throw new ApiError(400, "This conversation is very long. Please start a new message.");
  }
  message.replies.push({ body, sentBy: user._id, fromCustomer: true });
  message.status = "new";
  message.lastAt = new Date();
  message.seen = true;
  await message.save();
  events.customerAnswered(message, body);
  return forCustomer(message.toObject());
}

export async function list(query) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

  const filter = {};
  if (["new", "read", "replied"].includes(query.status)) {
    filter.status = query.status;
  }

  const search = searchRegex(query.search);
  if (search) {
    filter.$or = [{ name: search }, { email: search }, { message: search }, { topic: search }];
  }

  const sort = readSort(query, ["createdAt", "name", "status"], { lastAt: -1, createdAt: -1 });

  const [items, total] = await Promise.all([
    Message.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Message.countDocuments(filter),
  ]);

  return { items, page, limit, total, pages: Math.ceil(total / limit) || 1 };
}

export async function stats() {
  const rows = await Message.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);

  const counts = { new: 0, read: 0, replied: 0 };
  for (const row of rows) {
    counts[row._id] = row.count;
  }

  return { ...counts, total: counts.new + counts.read + counts.replied };
}

export async function getOne(id) {
  const message = await findMessage(id);
  if (message.status === "new") {
    message.status = "read";
    await message.save();
  }
  return message.populate(populateReplies);
}

export async function setStatus(id, status) {
  const message = await findMessage(id);
  message.status = status;
  await message.save();
  return message.populate(populateReplies);
}

export async function reply(adminId, id, { subject, body }) {
  const message = await findMessage(id);
  const finalSubject = subject || `Re: your message to us (${message.topic})`;

  try {
    await sendMail({
      to: message.email,
      ...replyMail({
        name: message.name,
        body,
        subject: finalSubject,
        original: message.replies.findLast((r) => r.fromCustomer)?.body || message.message,
      }),
    });
  } catch (error) {
    console.error("Reply email failed:", error.message);
    throw new ApiError(502, "The email could not be sent. Check the mail settings and try again.");
  }

  message.replies.push({ subject: finalSubject, body, sentBy: adminId });
  message.status = "replied";
  message.lastAt = new Date();
  message.seen = false;
  await message.save();
  events.adminAnswered(message, body);
  return message.populate(populateReplies);
}

export async function remove(id) {
  const message = await findMessage(id);
  await message.deleteOne();
}
