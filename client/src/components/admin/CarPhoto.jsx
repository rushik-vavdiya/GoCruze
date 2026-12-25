import { useState } from "react";
import { CarFront } from "lucide-react";
import { imageUrl } from "../../utils/image.js";

// A car photo in a list. The box is 3:2, like the photos. A photo that is wider than the box is
// fitted inside it instead of filled, so the front and back of the car are never cut off.
// The photo is absolute so that a square one cannot stretch the box and lose its lower half.
export default function CarPhoto({ src, className = "w-28", icon: Icon = CarFront }) {
  const [wide, setWide] = useState(false);
  return (
    <span className={`relative grid aspect-[3/2] shrink-0 place-items-center overflow-hidden rounded-xl bg-stone-100 text-stone-400 ${className}`}>
      {src
        ? <img src={imageUrl(src, 400)} alt="" loading="lazy" decoding="async" onLoad={(e) => setWide(e.target.naturalWidth / e.target.naturalHeight > 1.6)} className={`absolute inset-0 size-full ${wide ? "object-contain p-1" : "object-cover object-[50%_60%]"}`} />
        : <Icon className="size-6" aria-hidden="true" />}
    </span>
  );
}
