import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as messageService from "./message.service.js";

export const create = asyncHandler(async (req, res) => {
  await messageService.create(req.body, req.user);
  sendResponse(res, 201, "Message received");
});

export const listMine = asyncHandler(async (req, res) => {
  const data = await messageService.listMine(req.user);
  sendResponse(res, 200, "Your messages", data);
});

export const openMine = asyncHandler(async (req, res) => {
  const message = await messageService.openMine(req.user, req.params.id);
  sendResponse(res, 200, "Your message", {
    message,
  });
});

export const answer = asyncHandler(async (req, res) => {
  const message = await messageService.answer(req.user, req.params.id, req.body.body);
  sendResponse(res, 201, "Message sent", {
    message,
  });
});

export const list = asyncHandler(async (req, res) => {
  const data = await messageService.list(req.query);
  sendResponse(res, 200, "Message list", data);
});

export const stats = asyncHandler(async (req, res) => {
  const data = await messageService.stats();
  sendResponse(res, 200, "Message counts", data);
});

export const getOne = asyncHandler(async (req, res) => {
  const message = await messageService.getOne(req.params.id);
  sendResponse(res, 200, "Message", { message });
});

export const setStatus = asyncHandler(async (req, res) => {
  const message = await messageService.setStatus(req.params.id, req.body.status);
  sendResponse(res, 200, "Message updated", {
    message,
  });
});

export const reply = asyncHandler(async (req, res) => {
  const message = await messageService.reply(req.user._id, req.params.id, req.body);
  sendResponse(res, 200, "Reply sent", { message });
});

export const remove = asyncHandler(async (req, res) => {
  await messageService.remove(req.params.id);
  sendResponse(res, 200, "Message deleted");
});
