// If any image fails to load (deleted file, bad link, offline), show a small
// grey car picture instead of the browser's broken-image icon.
// "error" events do not bubble, so we listen in the capture phase on the document.
const PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90" fill="none" stroke="#a8a29e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect width="120" height="90" fill="#e7e5e4" stroke="none"/>' +
      '<path d="M30 55v-8l7-14h46l7 14v8M30 55h60M30 55v6h10v-6M80 55v6h10v-6"/><circle cx="42" cy="50" r="2" fill="#a8a29e"/><circle cx="78" cy="50" r="2" fill="#a8a29e"/></svg>'
  );

export function watchBrokenImages() {
  document.addEventListener(
    "error",
    (event) => {
      const img = event.target;
      if (!(img instanceof HTMLImageElement) || img.dataset.broken) return;
      img.dataset.broken = "true";
      img.removeAttribute("srcset");
      img.src = PLACEHOLDER;
    },
    true
  );
}
