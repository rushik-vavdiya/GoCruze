import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { closeLive } from "../../live.js";
import { env } from "../../config/env.js";
import { Session } from "./session.model.js";
import { PushDevice } from "../notification/notification.model.js";

const DAY_MS = 24 * 60 * 60 * 1000;

export function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function signAccessToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET);
}

function newRefreshToken() {
  return crypto.randomBytes(48).toString("hex");
}
function refreshExpiry() {
  return new Date(Date.now() + env.REFRESH_TOKEN_EXPIRES_DAYS * DAY_MS);
}

function deviceInfo(req) {
  return {
    userAgent: (req.get("user-agent") || "").slice(0, 300),
    ip: req.ip || "",
  };
}

export async function createSession(userId, req) {
  const token = newRefreshToken();
  await Session.create({
    user: userId,
    tokenHash: hashToken(token),
    expiresAt: refreshExpiry(),
    ...deviceInfo(req),
  });
  return token;
}

export async function rotateSession(oldToken, req) {
  const token = newRefreshToken();
  const session = await Session.findOneAndUpdate(
    { tokenHash: hashToken(oldToken), expiresAt: { $gt: new Date() } },
    {
      tokenHash: hashToken(token),
      expiresAt: refreshExpiry(),
      lastUsedAt: new Date(),
      ...deviceInfo(req),
    },
    { returnDocument: "after" }
  );
  if (!session) {
    return null;
  }
  return { session, token };
}

export function deleteSession(token) {
  return Session.deleteOne({ tokenHash: hashToken(token) });
}

export function deleteAllSessions(userId, exceptToken) {
  closeLive(userId);

  const filter = { user: userId };
  if (exceptToken) {
    filter.tokenHash = { $ne: hashToken(exceptToken) };
  }

  return Promise.all([Session.deleteMany(filter), PushDevice.deleteMany({ user: userId })]);
}
