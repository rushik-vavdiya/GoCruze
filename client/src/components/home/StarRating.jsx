import { Star } from "lucide-react";

export default function StarRating({ value, size = "size-4" }) {
  return (
    <div className="flex gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${size} ${n <= value ? "fill-amber-400 text-amber-400" : "text-stone-300"}`} />
      ))}
    </div>
  );
}
