import { ApiError } from "../utils/ApiError.js";
import { isProduction } from "../config/env.js";

export function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, req, res, next) {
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
    message = err.message;
    if (err.code === "LIMIT_FILE_SIZE") {
      message = "Image is too large";
    }
  } else if (err.code === 11000) {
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

  if (statusCode >= 500) {
    console.error(err);
  }

  const body = { success: false, message };
  if (typeof code === "string") {
    body.code = code;
  }
  if (Array.isArray(errors) && errors.length) {
    body.errors = errors;
  }
  if (!isProduction && statusCode >= 500) {
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
}
