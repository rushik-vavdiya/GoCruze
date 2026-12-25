import { Server } from "socket.io";
import { env } from "./config/env.js";
import { ROLES } from "./config/roles.js";
import { userFromToken } from "./middlewares/auth.middleware.js";

let io = null;
function roomOf(userId) {
  return `user:${userId}`;
}

export function startLive(server) {
  io = new Server(server, {
    path: "/api/live",
    serveClient: false,
    maxHttpBufferSize: 10000,
    cors: { origin: env.FRONTEND_URL },
  });

  io.use(async (socket, next) => {
    try {
      socket.data.user = await userFromToken(socket.handshake.auth?.token);
      next();
    } catch {
      next(new Error("Please log in"));
    }
  });
  io.on("connection", (socket) => {
    const { user } = socket.data;
    socket.join(roomOf(user._id));
    if (user.role === ROLES.ADMIN) {
      socket.join("admins");
    }
  });
}

export function stopLive() {
  return io?.disconnectSockets(true);
}

export function tellUsers(userIds, note) {
  if (userIds.length) {
    io?.to(userIds.map(roomOf)).emit("notification", note);
  }
}
export function tellCarDates(carId) {
  return io?.emit("car-dates", { carId: String(carId) });
}
export function closeLive(userId) {
  return io?.in(roomOf(userId)).disconnectSockets(true);
}

export function liveFor(what) {
  return function (req, res, next) {
    if (req.method !== "GET") {
      res.on("finish", () => {
        if (res.statusCode < 400) {
          io?.to("admins").emit("changed", { what });
        }
      });
    }
    next();
  };
}
