import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as documentService from "./document.service.js";
import * as events from "../notification/notification.events.js";
import { ROLES } from "../../config/roles.js";

export const createDocument = asyncHandler(async (req, res) => {
  const document = await documentService.createDocument(req.user, req.body, req.file);
  if (req.user.role !== ROLES.ADMIN) {
    events.documentUploaded(document, req.user);
  }
  sendResponse(res, 201, "Document uploaded", { document });
});

export const getMyDocuments = asyncHandler(async (req, res) => {
  const result = await documentService.getMyDocuments(req.user);
  sendResponse(res, 200, "Your documents", result);
});

export const getDocuments = asyncHandler(async (req, res) => {
  const result = await documentService.getDocuments(req.query);
  sendResponse(res, 200, "Document list", result);
});

export const getDocument = asyncHandler(async (req, res) => {
  const document = await documentService.getDocument(req.user, req.params.id);
  sendResponse(res, 200, "Document", { document });
});

export const verifyDocument = asyncHandler(async (req, res) => {
  const document = await documentService.verifyDocument(req.params.id);
  events.documentChecked(document);
  sendResponse(res, 200, "Document verified", { document });
});

export const rejectDocument = asyncHandler(async (req, res) => {
  const document = await documentService.rejectDocument(req.params.id, req.body.reason);
  events.documentChecked(document);
  sendResponse(res, 200, "Document rejected", { document });
});

export const deleteDocument = asyncHandler(async (req, res) => {
  await documentService.deleteDocument(req.user, req.params.id);
  sendResponse(res, 200, "Document deleted");
});
