import { ChevronDown } from "lucide-react";

// Fields that are rarely needed, folded away so the form stays short.
export default function More({ title = "More settings", text, children }) {
  return (
    <details className="group rounded-3xl bg-white">
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 rounded-3xl px-5 py-4 sm:px-7 [&::-webkit-details-marker]:hidden">
        <span className="flex-1">
          <span className="block font-display text-[1.35rem] leading-tight text-stone-900">{title}</span>
          {text && <span className="block text-sm text-stone-600">{text}</span>}
        </span>
        <ChevronDown className="size-6 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="space-y-5 px-5 pb-6 sm:px-7">{children}</div>
    </details>
  );
}
