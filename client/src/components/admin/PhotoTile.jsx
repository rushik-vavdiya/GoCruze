import { Trash2 } from "lucide-react";

// One photo in a form. `onRemove` adds a remove button, `tag` a small word on the corner.
export default function PhotoTile({ src, alt = "", tag, onRemove, className = "aspect-[4/3]" }) {
  return (
    <div className={`relative overflow-hidden rounded-xl bg-stone-200 ${className}`}>
      <img src={src} alt={alt} loading="lazy" className="size-full object-cover" />
      {tag && <span className="absolute top-2 left-2 rounded-md bg-amber-400 px-2 pt-1 pb-0.5 text-xs font-bold text-stone-900">{tag}</span>}
      {onRemove && <button type="button" onClick={onRemove} aria-label="Remove photo" title="Remove photo" className="absolute top-2 right-2 grid size-11 place-items-center rounded-lg bg-stone-900 text-white hover:bg-red-700"><Trash2 className="size-5" aria-hidden="true" /></button>}
    </div>
  );
}
