export const documentReasons = ["The photo is not clear.", "The document has expired.", "The name does not match the account.", "This is the wrong document."];
export const driverReasons = ["The licence photo is not clear.", "The licence has expired.", "Some documents are missing.", "Not enough driving experience."];

// Ready-made reasons for a rejection: one press fills the text, which can still be changed.
export default function Reasons({ options, value, onPick }) {
  return (
    <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Ready-made reasons">
      {options.map((text) => (
        <button key={text} type="button" aria-pressed={value === text} onClick={() => onPick(text)}
          className={`min-h-11 rounded-lg border-2 px-3.5 pt-0.5 text-left text-sm font-bold transition-colors ${value === text ? "border-stone-900 bg-amber-400 text-stone-900" : "border-stone-300 bg-white text-stone-700 hover:border-stone-500"}`}>{text}</button>
      ))}
    </div>
  );
}
