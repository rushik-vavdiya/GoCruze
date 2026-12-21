// An expected error with an HTTP status. Throw it anywhere;
// error.middleware turns it into JSON for the client.
// `code` is a short name the frontend can check, e.g. "EMAIL_NOT_VERIFIED".
export class ApiError extends Error {
  constructor(statusCode, message, { code, errors } = {}) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
  }
}
