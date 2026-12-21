import { ApiError } from "../utils/ApiError.js";

export const validateId = (req, res, next) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
    return next(new ApiError(400, "Invalid id"));
  }
  next();
};
