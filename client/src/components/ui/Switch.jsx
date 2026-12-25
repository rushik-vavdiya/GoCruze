// On / off switch with a sentence next to it. onChange(true or false)
export default function Switch({ label, text, checked, onChange }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-4">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden="true" className="relative h-8 w-14 shrink-0 rounded-full border-2 border-stone-400 bg-stone-200 transition peer-checked:border-stone-900 peer-checked:bg-amber-400 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#1b6cff] after:absolute after:top-0.5 after:left-0.5 after:size-6 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-6 peer-checked:after:bg-stone-900" />
      <span>
        <span className="block text-sm leading-snug font-bold text-stone-900">{label}</span>
        {text && <span className="block text-xs text-stone-500">{text}</span>}
      </span>
    </label>
  );
}
