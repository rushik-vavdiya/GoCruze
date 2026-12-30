import axios, { getAdapter } from "axios";

// Public lists are reused for a short time, and identical requests made together
// share one network call. Changes made through the API clear this saved data.
const CACHE_TIME = 5 * 60 * 1000;
// Public data is also kept in this browser. On the next visit it shows at once,
// then refreshes quietly in the background (stale-while-revalidate).
const STORE_KEY = "gc-public-cache-v1";
const STORE_MAX_AGE = 60 * 60 * 1000;
// Read once and written back in one go, so several answers arriving together do not hold up the page
let store = null, saving = 0;
const readStore = () => {
  if (store) return store;
  try { store = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { store = {}; }
  return store;
};
const saveStore = () => {
  saving = 0;
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* storage full or blocked: skip */ }
};
const writeStore = (key, response) => {
  const all = readStore();
  all[key] = { at: Date.now(), data: response.data, status: response.status };
  const keys = Object.keys(all);
  if (keys.length > 40) delete all[keys.sort((a, b) => all[a].at - all[b].at)[0]];
  saving ||= setTimeout(saveStore, 1000);
};
const clearStore = () => { clearTimeout(saving); saving = 0; store = {}; try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ } };
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => { if (saving) { clearTimeout(saving); saveStore(); } });
  window.addEventListener("storage", (e) => { if (e.key === STORE_KEY && !saving) store = null; });
}
const cachedResponses = new Map();
const pendingRequests = new Map();
// Private GETs (bookings, documents...) are never stored, but two identical requests at the same moment share one call.
const privateInFlight = new Map();
let cacheVersion = 0;
const defaultAdapter = getAdapter(axios.defaults.adapter);
const publicData = /^\/(cars|categories|locations|reviews|stats|pages)(\/|\?|$)/;

const canReuse = (config) => {
  const method = (config.method || "get").toLowerCase();
  const url = config.url || "";
  return method === "get" && publicData.test(url) && !url.startsWith("/reviews/me");
};

const copyResponse = (response) => ({
  ...response,
  data: typeof structuredClone === "function" ? structuredClone(response.data) : response.data,
});

// The HTML starts these calls before React boots. Use that answer when the URL matches.
async function takePrefetch(config) {
  const bag = typeof window !== "undefined" && window.__gcPrefetch;
  if (!bag) return null;
  const uri = axios.getUri(config).replace(/^https?:\/\/[^/]+/, "");
  const wait = bag[uri] || bag[uri.replace(/\?.*$/, "") + (config.params ? "?" + new URLSearchParams(config.params).toString() : "")];
  if (!wait) return null;
  const fresh = Date.now() - wait.at < CACHE_TIME;
  Object.keys(bag).forEach((key) => { if (bag[key] === wait) delete bag[key]; });
  if (!fresh) return null;
  try {
    const early = await wait;
    if (!early || early.status !== 200) return null;
    return { data: early.data, status: early.status, statusText: early.statusText || "OK", headers: {}, config, request: {} };
  } catch {
    return null;
  }
}

async function cachedAdapter(config) {
  const method = (config.method || "get").toLowerCase();

  if (method !== "get") {
    try {
      return await defaultAdapter(config);
    } finally {
      if (!String(config.url || "").startsWith("/auth/")) {
        cacheVersion += 1;
        cachedResponses.clear();
        pendingRequests.clear();
        clearStore();
        if (window.__gcPrefetch) window.__gcPrefetch = {};
      }
    }
  }

  if (!canReuse(config)) {
    const who = config.headers?.Authorization || config.headers?.authorization || "";
    if (!who || config.responseType === "blob") return defaultAdapter(config);
    const privateKey = `${axios.getUri(config)}|${who}`;
    if (privateInFlight.has(privateKey)) return copyResponse(await privateInFlight.get(privateKey));
    const call = defaultAdapter(config).finally(() => privateInFlight.delete(privateKey));
    privateInFlight.set(privateKey, call);
    return call;
  }

  const auth = config.headers?.Authorization || config.headers?.authorization || "";
  const reviewNeedsUser = String(config.url || "").startsWith("/reviews");
  const key = `${axios.getUri(config)}|${reviewNeedsUser ? auth : ""}`;
  const saved = cachedResponses.get(key);

  if (saved && saved.expires > Date.now()) return copyResponse(saved.response);
  if (pendingRequests.has(key)) return copyResponse(await pendingRequests.get(key));

  const startedAt = cacheVersion;
  const request = takePrefetch(config)
    .then((early) => early || defaultAdapter(config))
    .then((response) => {
      if (startedAt === cacheVersion && response.status === 200) {
        cachedResponses.set(key, { response, expires: Date.now() + CACHE_TIME });
        if (!reviewNeedsUser) writeStore(key, response);
      }
      return response;
    })
    .finally(() => pendingRequests.delete(key));

  pendingRequests.set(key, request);

  // Seen before in this browser: show it now, refresh behind the scenes.
  const old = reviewNeedsUser ? null : readStore()[key];
  if (old && Date.now() - old.at < STORE_MAX_AGE) {
    request.catch(() => {});
    return copyResponse({ data: old.data, status: old.status, statusText: "OK", headers: {}, config, request: {} });
  }
  return copyResponse(await request);
}

// The access token lives only in memory (not localStorage), so page scripts
// cannot steal it from storage. The refresh token is an httpOnly cookie.
let accessToken = null;
let refreshTimer = null;
export const getAccessToken = () => accessToken;
let refreshPromise = null;
let onSessionEnd = () => {};
let onUserChange = () => {};

export const api = axios.create({ baseURL: "/api/v1", withCredentials: true, adapter: cachedAdapter, timeout: 45000 });

// AuthProvider registers what to do when the session ends or the user changes
export const setAuthHandlers = ({ sessionEnd, userChange }) => {
  onSessionEnd = sessionEnd;
  onUserChange = userChange;
};

// Reads "exp" from the JWT so we can refresh one minute before it expires
const secondsLeft = (token) => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.exp - Date.now() / 1000;
  } catch {
    return 0;
  }
};

export const setAccessToken = (token) => {
  accessToken = token;
  clearTimeout(refreshTimer);
  if (token) markAnonymous(false);
  if (token) {
    const wait = Math.max(5, secondsLeft(token) - 60) * 1000;
    refreshTimer = setTimeout(() => refreshSession().catch(() => {}), wait);
  }
};

// Gets a new access token using the refresh cookie.
// - One request at a time in this tab (refreshPromise)
// - One request at a time across tabs (navigator.locks), so two tabs never
//   use the same refresh token at once
// A visitor with no session is remembered, so public pages stop asking the server
// "am I logged in?" on every load. Cleared on login. Existing users are unaffected.
const ANON_KEY = "gc-anon";
export const knownAnonymous = () => {
  try { return localStorage.getItem(ANON_KEY) === "1"; } catch { return false; }
};
const markAnonymous = (value) => {
  try { value ? localStorage.setItem(ANON_KEY, "1") : localStorage.removeItem(ANON_KEY); } catch { /* ignore */ }
};

export const refreshSession = () => {
  if (!refreshPromise) {
    const run = async () => {
      const { data } = await axios.post("/api/v1/auth/refresh", null, { withCredentials: true });
      setAccessToken(data.data.accessToken);
      onUserChange(data.data.user);
      return data.data;
    };
    const locked = navigator.locks
      ? () => navigator.locks.request("auth-refresh", run)
      : run;

    refreshPromise = locked()
      .catch((error) => {
        // Only "no session" (401) signs the person out. No signal, a busy or a sleeping server is not the end: try again soon.
        if (error?.response?.status === 401) {
          setAccessToken(null);
          markAnonymous(true);
          onSessionEnd();
        } else {
          clearTimeout(refreshTimer);
          refreshTimer = setTimeout(() => refreshSession().catch(() => {}), 10000);
        }
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

// Add "Authorization: Bearer <token>" to every request
api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  // Public lists do not need the login cookie, so the browser can reuse a plain GET.
  const url = config.url || "";
  if ((config.method || "get").toLowerCase() === "get" && publicData.test(url) && !url.startsWith("/reviews")) {
    config.withCredentials = false;
  }
  return config;
});

// If the token expired, refresh once and repeat the request
api.interceptors.response.use(
  (response) => {
    // Something was saved: the admin menu counts again what still waits (AdminLayout.jsx)
    if ((response.config.method || "get").toLowerCase() !== "get" && !String(response.config.url).startsWith("/auth/")) window.dispatchEvent(new Event("saved"));
    return response;
  },
  async (error) => {
    const original = error.config;
    const expired = error.response?.status === 401 && error.response.data?.code === "TOKEN_EXPIRED";

    if (expired && !original._retried) {
      original._retried = true;
      await refreshSession();
      return api(original);
    }

    // The free host can be asleep: a read that fails because of that is tried once more
    const method = (original?.method || "get").toLowerCase();
    const status = error.response?.status;
    const asleep = !error.response || status === 502 || status === 503 || status === 504;
    if (original && method === "get" && asleep && !original._retriedAsleep) {
      original._retriedAsleep = true;
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return api(original);
    }
    throw error;
  }
);

// Wake the API as soon as the site opens, so the first real request is not slow
if (typeof window !== "undefined" && !window.__gcPrefetch?.["/api/v1/health"]) {
  fetch("/api/v1/health", { cache: "no-store" }).catch(() => {});
}
