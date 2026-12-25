import { ApiError } from "../utils/ApiError.js";
import { verifyAccessToken } from "../modules/auth/token.service.js";
import { User } from "../modules/user/user.model.js";

function readToken(token) {
  try {
    return verifyAccessToken(token);
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new ApiError(401, "Token expired", { code: "TOKEN_EXPIRED" });
    }
    throw new ApiError(401, "Invalid token", { code: "INVALID_TOKEN" });
  }
}

export async function userFromToken(token) {
  if (!token) {
    throw new ApiError(401, "Please log in", { code: "NO_TOKEN" });
  }

  const payload = readToken(token);

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) {
    throw new ApiError(401, "Please log in", { code: "INVALID_TOKEN" });
  }

  if (user.passwordChangedAt && Math.floor(user.passwordChangedAt / 1000) > payload.iat) {
    throw new ApiError(401, "Password was changed. Please log in again.", {
      code: "INVALID_TOKEN",
    });
  }
  return user;
}

export async function protect(req, res, next) {
  try {
    const header = req.get("authorization") || "";
    let token = null;
    if (header.startsWith("Bearer ")) {
      token = header.slice(7);
    }

    req.user = await userFromToken(token);
    next();
  } catch (error) {
    next(error);
  }
}

export function allowRoles(...roles) {
  return function (req, res, next) {
    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(403, "You do not have permission to do this", { code: "FORBIDDEN" })
      );
    }
    next();
  };
}
