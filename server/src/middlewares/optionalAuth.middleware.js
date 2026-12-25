import { verifyAccessToken } from "../modules/auth/token.service.js";
import { User } from "../modules/user/user.model.js";

export async function optionalAuth(req, res, next) {
  const header = req.get("authorization") || "";
  if (!header.startsWith("Bearer ")) {
    return next();
  }

  try {
    const payload = verifyAccessToken(header.slice(7));
    const user = await User.findById(payload.sub);
    const passwordChanged =
      user?.passwordChangedAt && Math.floor(user.passwordChangedAt / 1000) > payload.iat;
    if (user?.isActive && !passwordChanged) {
      req.user = user;
    }
  } catch {
    req.user = undefined;
  }
  next();
}
