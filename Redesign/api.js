/* =====================================================================
   The one place where these pages meet a server.
   LIVE = false  -> preview: nothing leaves the browser. Sign-in, bookings and
                    documents are remembered on this device only, and the pages say so.
   To go live, fill in send() and Store with calls to your API (/api/v1/...)
   and set LIVE = true. Passwords and files are never stored here.
   ===================================================================== */
const LIVE = false;
const Store = {
  all() { try { return JSON.parse(localStorage.getItem('gocruze-preview')) || {}; } catch { return {}; } },
  get(k, none = null) { return this.all()[k] ?? none; },
  set(k, v) { try { localStorage.setItem('gocruze-preview', JSON.stringify({ ...this.all(), [k]: v })); } catch { /* private window */ } return v; }
};
/* kind: contact | convoy | helicopter | driver | booking | login | register ... */
async function send(kind, data) {
  if (LIVE) throw new Error('Connect send() in api.js to your API first');
  await new Promise(r => setTimeout(r, 500));
  return { ok: true, preview: true };
}
