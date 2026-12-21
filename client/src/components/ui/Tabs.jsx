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
    <div role="tablist" aria-label={label} className={`inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-stone-200/60 p-1 ${className}`}>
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
            className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-amber-500 ${
              selected ? "bg-white font-medium text-stone-900 shadow-sm" : "text-stone-600 hover:text-stone-900"
            }`}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className={`rounded-full px-1.5 text-xs ${selected ? "bg-stone-100 text-stone-700" : "bg-stone-300/60 text-stone-600"}`}>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
