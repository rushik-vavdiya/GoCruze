import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CarFront, ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { imageUrl } from "../../utils/image.js";

// Car photos with thumbnails and a full-screen view. `images` is [{ url }], `name` is used for alt text.
export default function CarGallery({ images = [], name }) {
  const [photo, setPhoto] = useState(0);
  const [open, setOpen] = useState(false);
  const count = images.length;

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
      <div className="group relative mx-auto aspect-square w-full max-w-[460px] overflow-hidden rounded-3xl bg-stone-100 shadow-[0_18px_50px_-30px_rgba(28,25,23,0.45)] ring-1 ring-stone-900/5">
        <button type="button" onClick={() => setOpen(true)} className="relative block h-full w-full overflow-hidden" aria-label={`Open ${name} photo ${photo + 1} full screen`}>
          <img src={imageUrl(images[photo].url, 1000)} alt={`${name}, photo ${photo + 1}`} decoding="async" className="h-full w-full object-contain transition duration-500 group-hover:scale-[1.01]" />
        </button>
        <span className="pointer-events-none absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-stone-950/65 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
          <Expand className="size-3.5" aria-hidden="true" />
          {photo + 1} / {count}
        </span>
      </div>

      {count > 1 && (
        <div className="mt-4 flex gap-3 overflow-x-auto px-0.5 pb-1 sm:justify-center">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              onClick={() => setPhoto(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === photo ? "true" : undefined}
              className={`h-20 w-28 shrink-0 overflow-hidden rounded-xl transition-all duration-200 ${i === photo ? "ring-2 ring-stone-900 ring-offset-2" : "opacity-65 ring-1 ring-stone-200 hover:opacity-100 hover:ring-stone-300"}`}
            >
              <img src={imageUrl(img.url, 240)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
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
            <div className="relative flex flex-1 items-center justify-center px-4 pb-6">
              {count > 1 && (
                <button type="button" onClick={() => move(-1)} className="absolute left-3 z-10 grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:left-6" aria-label="Previous photo">
                  <ChevronLeft className="size-6" aria-hidden="true" />
                </button>
              )}
              <img src={imageUrl(images[photo].url, 1600)} alt={`${name}, photo ${photo + 1}`} className="max-h-full max-w-full rounded-lg object-contain" />
              {count > 1 && (
                <button type="button" onClick={() => move(1)} className="absolute right-3 z-10 grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:right-6" aria-label="Next photo">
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
