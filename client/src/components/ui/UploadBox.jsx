import { ImagePlus } from "lucide-react";
import { FieldNote } from "./FieldLabel.jsx";

// Big box to pick a photo. `onChange` gets the normal file input event.
export default function UploadBox({ label = "Choose a photo", hint = "JPG, PNG or WEBP, up to 5 MB", busy = false, error, multiple = false, onChange, className = "" }) {
  return (
    <div className={className}>
      <label className={`flex min-h-28 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-dashed px-4 py-5 text-center transition hover:border-stone-900 hover:bg-amber-50 has-focus-visible:outline-3 has-focus-visible:outline-[#1b6cff] ${error ? "border-red-700 bg-red-50" : "border-stone-300 bg-stone-50"}`}>
        <ImagePlus className="mb-1 size-7 text-stone-900" aria-hidden="true" />
        <span className="text-sm font-bold break-all text-stone-900">{busy ? "Uploading…" : label}</span>
        <span className="text-xs text-stone-500">{hint}</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} disabled={busy} aria-invalid={!!error} onChange={onChange} className="sr-only" />
      </label>
      <FieldNote error={error} />
    </div>
  );
}
