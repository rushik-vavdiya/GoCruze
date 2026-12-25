import { env, isProduction } from "../../config/env.js";

export const REFRESH_COOKIE = "refreshToken";

const cookieOptions = {
  httpOnly: true,
  secure: isProduction || env.COOKIE_SAME_SITE === "none",
  sameSite: env.COOKIE_SAME_SITE,
  path: "/api/v1/auth",
};

export function setRefreshCookie(res, token) {
  return res.cookie(REFRESH_COOKIE, token, {
    ...cookieOptions,
    maxAge: env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearRefreshCookie(res) {
  return res.clearCookie(REFRESH_COOKIE, cookieOptions);
}
