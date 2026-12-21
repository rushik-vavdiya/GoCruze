// Keeps public list responses in memory for a short time, so repeat requests
// do not wait for the database again. Any successful change clears the saved responses.

const TTL = 60 * 1000;
const cache = new Map();
let version = 0;

const publicList = /^\/api\/v1\/(cars|categories|locations|reviews|stats)(\/|$)/;

export function clearDataCache() {
  version += 1;
  cache.clear();
}

export function cachePublicData(req, res, next) {
  if (req.method !== "GET") {
    // Login and session requests do not change the public lists.
    if (!req.originalUrl.startsWith("/api/v1/auth/")) {
      res.on("finish", () => {
        if (res.statusCode < 400) clearDataCache();
      });
    }
    return next();
  }

  const path = req.originalUrl.split("?")[0];
  if (!publicList.test(path)) return next();

  // Admin review lists can include hidden reviews, so logged-in review requests are not shared.
  if (path.startsWith("/api/v1/reviews") && (req.get("authorization") || path.startsWith("/api/v1/reviews/me"))) {
    return next();
  }

  const key = req.originalUrl;
  const saved = cache.get(key);
  if (saved && saved.expires > Date.now()) {
    res.set("X-Data-Cache", "HIT");
    return res.status(saved.status).json(saved.body);
  }

  const startedAt = version;
  const sendJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode === 200 && startedAt === version) {
      if (cache.size > 200) cache.clear();
      cache.set(key, { status: res.statusCode, body, expires: Date.now() + TTL });
    }
    res.set("X-Data-Cache", "MISS");
    return sendJson(body);
  };

  next();
}
