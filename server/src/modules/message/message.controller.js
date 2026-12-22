import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as messageService from "./message.service.js";

export const create = asyncHandler(async (req, res) => {
  await messageService.create(req.body);
  sendResponse(res, 201, "Message received");
});

export const list = asyncHandler(async (req, res) => {
  sendResponse(res, 200, "Message list", await messageService.list(req.query));
});

export const stats = asyncHandler(async (req, res) => {
  sendResponse(res, 200, "Message counts", await messageService.stats());
});

export const getOne = asyncHandler(async (req, res) => {
  sendResponse(res, 200, "Message", { message: await messageService.getOne(req.params.id) });
});

export const setStatus = asyncHandler(async (req, res) => {
  sendResponse(res, 200, "Message updated", { message: await messageService.setStatus(req.params.id, req.body.status) });
});

export const reply = asyncHandler(async (req, res) => {
  const message = await messageService.reply(req.user._id, req.params.id, req.body);
  sendResponse(res, 200, "Reply sent", { message });
});

export const remove = asyncHandler(async (req, res) => {
  await messageService.remove(req.params.id);
  sendResponse(res, 200, "Message deleted");
});
