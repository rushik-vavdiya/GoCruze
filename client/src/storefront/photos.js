// The biggest photos have smaller copies. name-2k.webp is made for screens up to Full HD and looks the same there.
// name-m.webp is 1400px wide and is used only where the photo is drawn no wider than that on this screen.
// Sharper screens (2K, 4K, Retina) get the full photo.
const COPIES = ["india-gate", "drive-coast", "drive-hills", "drive-highway", "road-hills", "road-coast", "road-lake", "palace-gold", "night-road", "heli-lawn"];
// Raise the number when a -2k copy is replaced, so browsers fetch the new one
const COPY_V = { "drive-coast": "?v=3", "india-gate": "?v=3", "road-hills": "?v=3", "drive-hills": "?v=3" };
// width / height of the photos that have a name-m.webp copy
const SHAPE = {
  "india-gate": 1.5, "drive-coast": 1.5, "drive-hills": 1.68, "drive-highway": 1.5, "road-hills": 1.5, "road-coast": 1.5, "road-lake": 1.5,
  "road-heritage": 1.5, "palace-gold": 2.53, "night-road": 1.78, "heli-lawn": 1.5, "city-night": 1.8, "cabin-day": 1.51, "be-driven": 1.5, "drive-self": 1.5,
};
const dpr = devicePixelRatio || 1;
const big = screen.width * dpr > 2000;
// The window the photo is drawn in. A little extra room keeps it sharp if the window grows a bit.
const W = innerWidth * 1.05, H = innerHeight * 1.05;
const mid = (name) => (name === "palace-gold" ? 1500 : 1400);

// How many screen pixels wide a photo is when it covers a box of w × h
export const cover = (name, w = W, h = H, zoom = 1) => Math.max(w, h * (SHAPE[name] || 1.5)) * zoom * dpr;
export const screenSize = { w: W, h: H };

const fits = (name, need) => !!SHAPE[name] && need <= mid(name);

// storefront.css picks its background photos with these classes
const html = document.documentElement.classList;
html.toggle("big-screen", big);
const phone = innerWidth <= 600;
html.toggle("mid-night-road", fits("night-road", phone ? cover("night-road", W, W * 1.18) : cover("night-road", W, Math.max(Math.min(H, 920), 1000))));
html.toggle("mid-palace", fits("palace-gold", cover("palace-gold", W + 80, innerWidth <= 820 ? 400 : Math.min(1000, Math.max(H - 250, W * 0.38, 500)))));
html.toggle("mid-city-night", fits("city-night", cover("city-night", W, Math.min(Math.max(H, 680), 900))));

// version: only for photos that were replaced once, so browsers fetch the new one
// need: how many screen pixels wide the photo is drawn (see cover)
export const photo = (name, version = "?v=2", need) => {
  if (fits(name, need ?? cover(name, W, H))) return `/design/photos/${name}-m.webp`;
  return `/design/photos/${name}${COPIES.includes(name) && !big ? `-2k.webp${COPY_V[name] || ""}` : `.webp${version}`}`;
};
