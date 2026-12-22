// Pill tabs. `tabs` is [{ value, label, count? }], `value` is selected, `onChange(value)` is called on click.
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
    <div role="tablist" aria-label={label} className={`inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-white p-1 ring-1 ring-stone-200 ${className}`}>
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
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-amber-500 ${
              selected ? "bg-stone-900 font-medium text-white shadow-sm" : "text-stone-600 hover:text-stone-900"
            }`}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className={`rounded-full px-1.5 text-xs ${selected ? "bg-white/20 text-white" : "bg-stone-200 text-stone-600"}`}>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
