import { createHash } from "node:crypto";

const TTL = 3 * 60 * 1000;
const cache = new Map();
let version = 0;

const publicList = /^\/api\/v1\/(cars|categories|locations|reviews|stats|pages)(\/|$)/;

export function clearDataCache() {
  version += 1;
  cache.clear();
}

function sendSaved(req, res, saved, state) {
  res.set({
    "X-Data-Cache": state,
    ETag: saved.etag,
    "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
    "Content-Type": "application/json; charset=utf-8",
  });
  if (req.get("if-none-match") === saved.etag) {
    return res.status(304).end();
  }
  return res.status(saved.status).send(saved.json);
}

function keepPrivate(res) {
  return res.set("Cache-Control", "private, no-store");
}

export function cachePublicData(req, res, next) {
  if (req.method !== "GET") {
    keepPrivate(res);
    if (!req.originalUrl.startsWith("/api/v1/auth/")) {
      res.on("finish", () => {
        if (res.statusCode < 400) {
          clearDataCache();
        }
      });
    }
    return next();
  }

  const path = req.originalUrl.split("?")[0];
  if (!publicList.test(path)) {
    keepPrivate(res);
    return next();
  }

  if (
    path.startsWith("/api/v1/reviews") &&
    (req.get("authorization") || path.startsWith("/api/v1/reviews/me"))
  ) {
    keepPrivate(res);
    return next();
  }

  const key = req.originalUrl;
  const saved = cache.get(key);
  if (saved && saved.expires > Date.now()) {
    return sendSaved(req, res, saved, "HIT");
  }

  const startedAt = version;
  const sendJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode === 200 && startedAt === version) {
      if (cache.size > 200) {
        cache.clear();
      }
      const json = JSON.stringify(body);
      const etag = `"${createHash("sha1").update(json).digest("base64url")}"`;
      const entry = { status: 200, json, etag, expires: Date.now() + TTL };
      cache.set(key, entry);
      return sendSaved(req, res, entry, "MISS");
    }
    return sendJson(body);
  };

  next();
}
