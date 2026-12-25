import CountBadge from "./CountBadge.jsx";

// Row of tabs. `tabs` is [{ value, label, count?, waits? }] (waits: red badge, something has to be done), `value` is selected, `onChange(value)` is called on click.
export default function Tabs({ tabs, value, onChange, label = "Tabs", className = "" }) {
  function onKeyDown(event, index) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = (index + step + tabs.length) % tabs.length;
    onChange(tabs[next].value);
    event.currentTarget.parentElement.children[next]?.focus();
  }

  return (
    <div role="tablist" aria-label={label} className={`flex w-full sm:w-fit sm:max-w-full flex-wrap gap-0.5 rounded-xl bg-white p-1 sm:gap-1 ${className}`}>
      {tabs.map((tab, index) => {
        const selected = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={`inline-flex min-h-11 grow items-center justify-center gap-2 rounded-lg px-1.5 max-sm:text-[13px] sm:grow-0 sm:px-4 pt-0.5 text-sm font-bold whitespace-nowrap transition-colors ${selected ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"}`}
          >
            {tab.label}
            <CountBadge n={tab.waits} />
            {tab.count !== undefined && <span className="rounded-md bg-amber-400 px-1.5 text-xs text-stone-900">{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
