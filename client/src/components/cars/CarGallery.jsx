import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CarFront, ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { imageUrl } from "../../utils/image.js";

// Car photos with thumbnails and a full-screen view. `images` is [{ url }], `name` is used for alt text.
export default function CarGallery({ images = [], name }) {
  const [photo, setPhoto] = useState(0);
  const [open, setOpen] = useState(false);
  const count = images.length;
  const strip = useRef(null);
  const touchX = useRef(null);

  // Swipe left / right on a phone instead of using arrow buttons that cover the photo
  const swipe = {
    onTouchStart: (e) => { touchX.current = e.touches[0].clientX; },
    onTouchEnd: (e) => {
      if (touchX.current === null || count < 2) return;
      const dx = e.changedTouches[0].clientX - touchX.current;
      touchX.current = null;
      if (Math.abs(dx) > 40) move(dx < 0 ? 1 : -1);
    },
  };

  // Keep the chosen thumbnail in view (only moves the strip, not the page)
  useEffect(() => {
    const box = strip.current;
    const thumb = box?.children[photo];
    if (thumb) box.scrollTo({ left: thumb.offsetLeft - (box.clientWidth - thumb.clientWidth) / 2, behavior: "smooth" });
  }, [photo]);

  const move = (step) => setPhoto((current) => (current + step + count) % count);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
      if (event.key === "ArrowRight") setPhoto((current) => (current + 1) % count);
      if (event.key === "ArrowLeft") setPhoto((current) => (current - 1 + count) % count);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open, count]);

  if (!count) {
    return (
      <div className="grid aspect-[16/10] place-items-center rounded-2xl bg-stone-200 text-stone-400">
        <span className="flex flex-col items-center gap-2 text-sm">
          <CarFront className="size-10" aria-hidden="true" />
          No photo yet
        </span>
      </div>
    );
  }

  return (
    <div>
      <div {...swipe} className="group relative aspect-[4/3] w-full touch-pan-y overflow-hidden rounded-3xl bg-stone-100 ring-1 ring-stone-900/5 sm:aspect-[16/10]">
        <button type="button" onClick={() => setOpen(true)} className="absolute inset-0 block cursor-zoom-in" aria-label={`Open ${name} photo ${photo + 1} full screen`}>
          <img
            key={photo}
            src={imageUrl(images[photo].url, 1400)}
            alt={`${name}, photo ${photo + 1}`}
            decoding="async"
            className="h-full w-full animate-fade-in object-cover transition duration-700 group-hover:scale-[1.03]"
          />
        </button>

        {count > 1 && (
          <>
            <button type="button" onClick={() => move(-1)} className="absolute top-1/2 left-3 hidden size-11 sm:grid -translate-y-1/2 place-items-center rounded-full bg-white/90 text-stone-900 shadow-md transition hover:bg-white sm:left-5 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100" aria-label="Previous photo">
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => move(1)} className="absolute top-1/2 right-3 hidden size-11 sm:grid -translate-y-1/2 place-items-center rounded-full bg-white/90 text-stone-900 shadow-md transition hover:bg-white sm:right-5 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100" aria-label="Next photo">
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </>
        )}

        <span className="pointer-events-none absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-stone-950/70 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md sm:bottom-5 sm:left-5">
          {photo + 1} / {count}
        </span>
        <span className="pointer-events-none absolute right-4 bottom-4 grid size-9 place-items-center rounded-full bg-white/90 text-stone-900 sm:right-5 sm:bottom-5">
          <Expand className="size-4" aria-hidden="true" />
        </span>
      </div>

      {count > 1 && (
        <div ref={strip} className="relative -mx-1.5 mt-1 grid grid-flow-col auto-cols-[5.5rem] gap-3 overflow-x-auto px-1.5 py-2 [scrollbar-width:none] sm:auto-cols-fr [&::-webkit-scrollbar]:hidden">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              onClick={() => setPhoto(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === photo ? "true" : undefined}
              className={`relative aspect-[4/3] overflow-hidden rounded-2xl bg-stone-100 transition-all duration-200 ${i === photo ? "ring-2 ring-stone-900 ring-offset-2 ring-offset-[#faf9f6]" : "opacity-60 ring-1 ring-stone-200 hover:opacity-100"}`}
            >
              <img loading="lazy" src={imageUrl(img.url, 320)} alt="" decoding="async" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {open &&
        createPortal(
          <div className="fixed inset-0 z-[60] flex animate-fade-in flex-col bg-stone-950/95" role="dialog" aria-modal="true" aria-label={`${name} photos`}>
            <div className="flex items-center justify-between px-5 py-3 text-white">
              <span className="text-sm">{photo + 1} / {count}</span>
              <button type="button" onClick={() => setOpen(false)} autoFocus className="grid size-11 place-items-center rounded-lg hover:bg-white/10" aria-label="Close photos">
                <X className="size-6" aria-hidden="true" />
              </button>
            </div>
            <div {...swipe} className="relative flex flex-1 touch-pan-y items-center justify-center px-4 pb-6">
              {count > 1 && (
                <button type="button" onClick={() => move(-1)} className="absolute left-3 z-10 hidden size-11 sm:grid place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:left-6" aria-label="Previous photo">
                  <ChevronLeft className="size-6" aria-hidden="true" />
                </button>
              )}
              <img loading="lazy" src={imageUrl(images[photo].url, 1600)} alt={`${name}, photo ${photo + 1}`} className="max-h-full max-w-full rounded-lg object-contain" />
              {count > 1 && (
                <button type="button" onClick={() => move(1)} className="absolute right-3 z-10 hidden size-11 sm:grid place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:right-6" aria-label="Next photo">
                  <ChevronRight className="size-6" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
