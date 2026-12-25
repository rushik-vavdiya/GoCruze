import { useState } from "react";
import Button from "../ui/Button.jsx";
import Input from "../ui/Input.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import { PhotoPick } from "./JobTools.jsx";

// What the car meter shows, with a photo as proof. onSave(km, photo) must throw when it did not work.
export default function MeterForm({ label, hint, button, icon: Icon, start = "", note, onSave, onCancel, children }) {
  const [km, setKm] = useState(start === null ? "" : String(start));
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState("");
  const [noPhoto, setNoPhoto] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (km === "") return setError("Enter what the car meter shows");
    if (!photo) return setNoPhoto("Take a photo of the meter");
    setBusy(true);
    setError("");
    try { await onSave(Number(km), photo); } catch (err) { setError(getErrorMessage(err)); setBusy(false); }
  }
  return (
    <form onSubmit={submit} noValidate className="mt-5 space-y-4 border-t border-stone-900/15 pt-5">
      <Input label={label} type="number" inputMode="decimal" min="0" step="any" value={km} autoFocus onChange={(e) => { setKm(e.target.value); setError(""); }} error={error} hint={hint} placeholder="45210" />
      <PhotoPick label="Take a photo of the meter" file={photo} camera error={noPhoto} onPick={(f) => { setPhoto(f); setNoPhoto(""); }} />
      {note?.(km)}
      {children}
      <div className="flex flex-wrap gap-2.5">
        {onCancel && <Button variant="secondary" size="lg" onClick={onCancel}>Back</Button>}
        <Button type="submit" size="lg" className="flex-1" loading={busy}><Icon className="size-5" aria-hidden="true" /> {button}</Button>
      </div>
    </form>
  );
}
