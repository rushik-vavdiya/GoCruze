import { useEffect, useRef, useState } from "react";
import { calm } from "../../storefront/engine.js";
import { Arrow, Dialog } from "../../storefront/ui.jsx";
import { imageUrl } from "../../utils/image.js";

// Car photos: arrows, small pictures, swipe on a phone, and full screen. images: [{ url }]
export default function CarGallery({ images, name }) {
  const [shown, setShown] = useState([{ i: 0, dir: 0 }]); // the last one is on top, older ones stay below it until it has slid in
  const [big, setBig] = useState(false);
  const touch = useRef(0), swiped = useRef(false), thumbs = useRef(null);
  const n = images.length, [at, setAt] = useState(0), many = n > 1;

  const go = (to, dir = to > at ? 1 : -1) => {
    const i = (to + n) % n;
    if (i === at) return;
    setAt(i);
    // change at once: the small picture stands in until the sharp one has arrived
    setShown((s) => (calm ? [{ i, dir: 0 }] : [...s.filter((x) => x.i !== i).slice(-1), { i, dir }]));
  };
  // Fetch the photos on both sides ahead of time, so they are ready before the click
  useEffect(() => {
    if (many) for (const i of [(at + 1) % n, (at - 1 + n) % n]) new Image().src = imageUrl(images[i].url, 1600);
  }, [at, images, n, many]);
  // Keep the chosen small picture in view without moving the page
  useEffect(() => {
    const row = thumbs.current, b = row?.children[at];
    if (b) row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.clientWidth) / 2, behavior: calm ? "auto" : "smooth" });
  }, [at]);

  if (!n) return <div className="gal-main"><p className="none">Photos coming soon</p></div>;
  const arrows = many && (
    <>
      <button type="button" className="arrow l" aria-label="Previous photo" onClick={() => go(at - 1, -1)}><Arrow back /></button>
      <button type="button" className="arrow r" aria-label="Next photo" onClick={() => go(at + 1, 1)}><Arrow /></button>
    </>
  );
  return (
    <div>
      <div className="gal-main"
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; swiped.current = false; }}
        onTouchEnd={(e) => { const g = e.changedTouches[0].clientX - touch.current; if (many && Math.abs(g) > 40) { swiped.current = true; const d = g < 0 ? 1 : -1; go(at + d, d); } }}>
        {shown.map(({ i, dir }) => <img key={i} className={`shot1${dir ? (dir > 0 ? " next" : " prev") : ""}`} src={imageUrl(images[i].url, 1600)} alt={`${name}, photo ${i + 1}`} fetchPriority="high" style={{ background: `url("${imageUrl(images[i].url, 320)}") center / cover` }} onAnimationEnd={() => setShown((s) => s.slice(-1))} />)}
        <button type="button" className="zoom" aria-label="Open photo full screen" onClick={() => { if (!swiped.current) setBig(true); swiped.current = false; }} />
        {arrows}
        <span className="count">{at + 1} / {n}</span>
      </div>
      {many && <div className="thumbs" ref={thumbs}>{images.map((im, i) => <button type="button" key={im.url} aria-label={`Show photo ${i + 1}`} aria-current={i === at} onClick={() => go(i)}><img src={imageUrl(im.url, 320)} alt="" loading="lazy" /></button>)}</div>}
      <Dialog open={big} onClose={() => setBig(false)} className="big-view" aria-label="Car photos" onKeyDown={(e) => { if (many && e.key === "ArrowLeft") go(at - 1, -1); if (many && e.key === "ArrowRight") go(at + 1, 1); }}>
        <button type="button" className="shut" onClick={() => setBig(false)}>Close</button>
        {big && <img src={imageUrl(images[at].url, 1600)} alt={`${name}, photo ${at + 1}`} />}
        {arrows}
      </Dialog>
    </div>
  );
}
