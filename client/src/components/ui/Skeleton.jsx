// Grey placeholder shown while content loads. Size it with `className`, for example "h-40 w-full".
export default function Skeleton({ className = "h-4 w-full" }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-stone-200/70 ${className}`} />;
}

// Grid of card-shaped skeletons. `count` is how many cards to show.
export function SkeletonCards({ count = 6, className = "h-72" }) {
  return (
    <div role="status" aria-label="Loading" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className={`rounded-2xl ${className}`} />
      ))}
    </div>
  );
}
