import { Inbox, RefreshCw, TriangleAlert } from "lucide-react";
import Button from "./Button.jsx";

// Message for an empty list. `icon`, `title`, `text` and an optional `action` element.
export default function EmptyState({ icon: Icon = Inbox, title = "Nothing here yet", text, action, className = "" }) {
  return (
    <div className={`flex flex-col items-center rounded-[28px] border border-dashed border-stone-300 bg-white/70 px-6 py-16 text-center ${className}`}>
      <span className="grid size-14 place-items-center rounded-full bg-amber-100 text-amber-700">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-4 text-base font-medium text-stone-900">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-stone-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

// Message for a failed request. `onRetry` shows a "Try again" button.
export function ErrorState({ title = "Something went wrong", text = "We could not load this. Please try again.", onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-2xl border border-red-100 bg-red-50/50 px-6 py-14 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-red-100 text-red-700">
        <TriangleAlert className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-4 text-base font-medium text-stone-900">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-stone-600">{text}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-5" onClick={onRetry}>
          <RefreshCw className="size-4" aria-hidden="true" />
          Try again
        </Button>
      )}
    </div>
  );
}
