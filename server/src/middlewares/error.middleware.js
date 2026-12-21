import { ApiError } from "../utils/ApiError.js";
import { isProduction } from "../config/env.js";

// 404 for unknown API routes
export const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

// Last middleware: every error becomes { success: false, message, code?, errors? }
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let statusCode = 500;
  let message = "Something went wrong. Please try again.";
  let code;
  let errors;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    code = err.code;
    errors = err.errors;
  } else if (err.name === "MulterError") {
    statusCode = 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "Image is too large" : err.message;
  } else if (err.code === 11000) {
    // Unique index hit, e.g. two sign-ups with the same email at once
    const field = Object.keys(err.keyValue || {})[0] || "value";
    statusCode = 409;
    message = `This ${field} is already registered`;
    errors = [{ field, message }];
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = errors[0]?.message || "Invalid data";
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid id";
  } else if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON body";
  }

  if (statusCode >= 500) console.error(err);

  res.status(statusCode).json({
    success: false,
    message,
    ...(typeof code === "string" && { code }),
    ...(Array.isArray(errors) && errors.length && { errors }),
    ...(!isProduction && statusCode >= 500 && { stack: err.stack }),
  });
};
