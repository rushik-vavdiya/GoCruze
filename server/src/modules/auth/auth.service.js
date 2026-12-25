import { ApiError } from "../../utils/ApiError.js";
import { sendMail } from "../../config/mailer.js";
import { uploadImage } from "../../config/cloudinary.js";
import { User } from "../user/user.model.js";
import { Session } from "./session.model.js";
import { OTP_PURPOSE } from "./otp.model.js";
import { createOtp, verifyOtp } from "./otp.service.js";
import { verifyEmailMail, resetPasswordMail } from "./auth.emails.js";
import {
  signAccessToken,
  createSession,
  rotateSession,
  deleteSession,
  deleteAllSessions,
  hashToken,
} from "./token.service.js";

async function issueTokens(user, req) {
  return {
    user,
    accessToken: signAccessToken(user),
    refreshToken: await createSession(user._id, req),
  };
}

async function sendVerificationCode(user) {
  const code = await createOtp(user._id, OTP_PURPOSE.VERIFY_EMAIL);
  await sendMail({ to: user.email, ...verifyEmailMail(user.name, code) });
}

export async function register(data, file) {
  const taken = await User.findOne({ $or: [{ email: data.email }, { phone: data.phone }] });
  if (taken) {
    let field = "phone";
    if (taken.email === data.email) {
      field = "email";
    }
    throw new ApiError(409, `This ${field} is already registered`, {
      errors: [{ field, message: `This ${field} is already registered` }],
    });
  }

  let avatar;
  if (file) {
    avatar = await uploadImage(file.buffer);
  }

  const user = await User.create({ ...data, avatar });

  await sendVerificationCode(user);
  return { email: user.email };
}

export async function resendVerification(email) {
  const user = await User.findOne({ email });
  if (!user || user.isEmailVerified) {
    return;
  }
  await sendVerificationCode(user);
}

export async function verifyEmail({ email, otp }, req) {
  const user = await User.findOne({ email });
  if (!user) {
    throw new ApiError(400, "Code expired. Please request a new one.");
  }
  if (user.isEmailVerified) {
    throw new ApiError(400, "Email is already verified. Please log in.");
  }

  await verifyOtp(user._id, OTP_PURPOSE.VERIFY_EMAIL, otp);

  user.isEmailVerified = true;
  user.lastLoginAt = new Date();
  await user.save();

  return issueTokens(user, req);
}

export async function login({ email, password }, req) {
  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.checkPassword(password))) {
    throw new ApiError(401, "Invalid email or password");
  }
  if (!user.isActive) {
    throw new ApiError(403, "Your account is blocked. Please contact support.", {
      code: "ACCOUNT_BLOCKED",
    });
  }
  if (!user.isEmailVerified) {
    try {
      await sendVerificationCode(user);
    } catch (error) {
      if (error.code !== "OTP_COOLDOWN") {
        throw error;
      }
    }
    throw new ApiError(403, "Please verify your email. We sent you a code.", {
      code: "EMAIL_NOT_VERIFIED",
    });
  }

  user.lastLoginAt = new Date();
  await user.save();
  return issueTokens(user, req);
}

export async function refresh(refreshToken, req) {
  if (!refreshToken) {
    throw new ApiError(401, "Please log in", { code: "NO_SESSION" });
  }

  const result = await rotateSession(refreshToken, req);
  if (!result) {
    throw new ApiError(401, "Session expired. Please log in again.", { code: "NO_SESSION" });
  }

  const user = await User.findById(result.session.user);
  if (!user || !user.isActive) {
    await result.session.deleteOne();
    throw new ApiError(401, "Session expired. Please log in again.", { code: "NO_SESSION" });
  }

  return { user, accessToken: signAccessToken(user), refreshToken: result.token };
}

export async function logout(refreshToken) {
  if (refreshToken) {
    await deleteSession(refreshToken);
  }
}

export function logoutAll(userId) {
  return deleteAllSessions(userId);
}

export async function forgotPassword(email) {
  const user = await User.findOne({ email });
  if (!user || !user.isActive) {
    return;
  }

  try {
    const code = await createOtp(user._id, OTP_PURPOSE.RESET_PASSWORD);
    await sendMail({ to: user.email, ...resetPasswordMail(user.name, code) });
  } catch (error) {
    if (error.code !== "OTP_COOLDOWN") {
      throw error;
    }
  }
}

export async function resetPassword({ email, otp, password }) {
  const user = await User.findOne({ email });
  if (!user) {
    throw new ApiError(400, "Code expired. Please request a new one.");
  }

  await verifyOtp(user._id, OTP_PURPOSE.RESET_PASSWORD, otp);

  user.password = password;
  user.isEmailVerified = true;
  await user.save();

  await deleteAllSessions(user._id);
}

export async function changePassword(userId, { currentPassword, newPassword }, currentToken) {
  const user = await User.findById(userId).select("+password");
  if (!(await user.checkPassword(currentPassword))) {
    throw new ApiError(400, "Current password is wrong", {
      errors: [{ field: "currentPassword", message: "Current password is wrong" }],
    });
  }
  user.password = newPassword;
  await user.save();

  await deleteAllSessions(user._id, currentToken);

  return { user, accessToken: signAccessToken(user) };
}

export async function listSessions(userId, currentToken) {
  let currentHash = null;
  if (currentToken) {
    currentHash = hashToken(currentToken);
  }

  const sessions = await Session.find({ user: userId }).sort({ lastUsedAt: -1 }).lean();
  return sessions.map((s) => ({
    id: s._id,
    userAgent: s.userAgent,
    ip: s.ip,
    createdAt: s.createdAt,
    lastUsedAt: s.lastUsedAt,
    isCurrent: s.tokenHash === currentHash,
  }));
}

export async function revokeSession(userId, sessionId) {
  const result = await Session.deleteOne({ _id: sessionId, user: userId });
  if (!result.deletedCount) {
    throw new ApiError(404, "Session not found");
  }
}
