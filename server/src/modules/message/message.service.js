import { ApiError } from "../../utils/ApiError.js";
import { sendMail } from "../../config/mailer.js";
import { Message } from "./message.model.js";
import { replyMail } from "./message.emails.js";
import { readSort, searchRegex } from "../../utils/paginate.js";

const populateReplies = { path: "replies.sentBy", select: "name" };

const findMessage = async (id) => {
  const message = await Message.findById(id);
  if (!message) throw new ApiError(404, "Message not found");
  return message;
};

export const create = async (data) => Message.create(data);

export const list = async (query) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

  const filter = {};
  if (["new", "read", "replied"].includes(query.status)) filter.status = query.status;

  const search = searchRegex(query.search);
  if (search) filter.$or = [{ name: search }, { email: search }, { message: search }, { topic: search }];

  const sort = readSort(query, ["createdAt", "name", "status"]);

  const [items, total] = await Promise.all([
    Message.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
    Message.countDocuments(filter),
  ]);

  return { items, page, limit, total, pages: Math.ceil(total / limit) || 1 };
};

export const stats = async () => {
  const rows = await Message.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);
  const counts = { new: 0, read: 0, replied: 0 };
  rows.forEach((row) => (counts[row._id] = row.count));
  return { ...counts, total: counts.new + counts.read + counts.replied };
};

// Opening a new message marks it as read
export const getOne = async (id) => {
  const message = await findMessage(id);
  if (message.status === "new") {
    message.status = "read";
    await message.save();
  }
  return message.populate(populateReplies);
};

export const setStatus = async (id, status) => {
  const message = await findMessage(id);
  message.status = status;
  await message.save();
  return message.populate(populateReplies);
};

export const reply = async (adminId, id, { subject, body }) => {
  const message = await findMessage(id);
  const finalSubject = subject || `Re: your message to us (${message.topic})`;

  // Send first: if the mail fails nothing is saved and the admin sees the error.
  try {
    await sendMail({ to: message.email, ...replyMail({ name: message.name, body, subject: finalSubject, original: message.message }) });
  } catch (error) {
    console.error("Reply email failed:", error.message);
    throw new ApiError(502, "The email could not be sent. Check the mail settings and try again.");
  }

  message.replies.push({ subject: finalSubject, body, sentBy: adminId });
  message.status = "replied";
  await message.save();
  return message.populate(populateReplies);
};

export const remove = async (id) => {
  const message = await findMessage(id);
  await message.deleteOne();
};
