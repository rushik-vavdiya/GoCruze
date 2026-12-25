import { useState } from "react";
import { Car, Check, TriangleAlert } from "lucide-react";
import * as workApi from "../../api/work.api.js";
import StatusBadge from "../admin/StatusBadge.jsx";
import Button from "../ui/Button.jsx";
import Modal from "../ui/Modal.jsx";
import Textarea from "../ui/Textarea.jsx";
import { getErrorMessage } from "../../utils/errors.js";

// The customer and the office agreed that the trip is finished. The driver says how the car is (the box opens by itself), then brings it back.
export default function CarBack({ job, onSent }) {
  const { check, answer, returned } = job.back;
  const [open, setOpen] = useState(!check), [ok, setOk] = useState(null), [note, setNote] = useState("");
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);

  async function send(e) {
    e.preventDefault();
    if (ok === null) return setError("Choose how the car is");
    if (!ok && note.trim().length < 2) return setError("Write what the problem is");
    setBusy(true);
    setError("");
    try {
      const day = await workApi.checkCar(job._id, ok, note.trim());
      setOpen(false);
      onSent(day, "Sent to the customer and the office");
    } catch (err) { setError(getErrorMessage(err)); } finally { setBusy(false); }
  }

  const title = `car-${job._id}`;
  const rows = [
    ["The car", check ? ["verified", "rejected"][check.ok ? 0 : 1] : "pending", check ? (check.ok ? "No problem" : "Has a problem") : "Not checked yet"],
    ["Customer", answer ? (answer.agree ? "verified" : "rejected") : "pending", answer ? (answer.agree ? "Agrees" : "Does not agree") : "No answer yet"],
    ["Back at the office", returned ? "verified" : "pending", returned ? "Yes" : "Not yet"],
  ];
  return (
    <div className="mt-5 rounded-2xl bg-stone-100 p-4 text-stone-900">
      <p className="text-base font-bold">{check ? (returned ? "The car is back. Good work!" : "Bring the car back to the office") : "Everybody agrees. How is the car?"}</p>
      <ul className="mt-1 divide-y divide-stone-200 text-sm">{rows.map(([who, look, text]) => <li key={who} className="flex items-center justify-between gap-3 py-2">{who}<StatusBadge status={look} label={text} /></li>)}</ul>
      {check?.note && <p className="mt-1 text-sm break-words">You wrote: {check.note}</p>}
      {answer && !answer.agree && <p className="mt-1 text-sm break-words text-red-800">The customer says: {answer.note}</p>}
      <p className="mt-1 text-sm text-stone-600">{returned ? "The office takes the money and the key, then your job is completed." : `${job.car.location ? `Drive to ${job.car.location}. ` : ""}One person of the customer comes along to pay. Give the key to the office.`}</p>
      {!answer?.agree && <Button size="lg" variant={check ? "secondary" : "accent"} className="mt-3 w-full" onClick={() => { setError(""); setOpen(true); }}><Car className="size-5" aria-hidden="true" /> {check ? "Change what I said about the car" : "Check the car"}</Button>}

      <Modal open={open} onClose={() => setOpen(false)} labelledBy={title}>
        <h2 id={title} className="pr-8 text-2xl text-stone-900">How is the car?</h2>
        <p className="mt-1 text-sm text-stone-600">Walk around {job.car.name} with the customer. Look at the body, the glass, the tyres and the seats.</p>
        <form onSubmit={send} noValidate className="mt-5 space-y-4">
          <fieldset>
            <legend className="sr-only">How is the car?</legend>
            <div className="grid gap-2">
              {[[true, "The car is fine", Check], [false, "There is a problem", TriangleAlert]].map(([value, text, Icon]) => (
                <label key={text} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-[10px] border-2 border-stone-900 px-4 pt-0.5 text-base font-bold has-focus-visible:outline-3 has-focus-visible:outline-blue-600 ${ok === value ? "bg-stone-900 text-white" : "bg-white text-stone-900"}`}>
                  <input type="radio" name="car" className="sr-only" checked={ok === value} onChange={() => { setOk(value); setError(""); }} /><Icon className="size-5" aria-hidden="true" /> {text}
                </label>
              ))}
            </div>
          </fieldset>
          <Textarea label={ok === false ? "What is the problem?" : "Message (can be empty)"} rows={3} maxLength={300} value={note} onChange={(e) => { setNote(e.target.value); setError(""); }} placeholder={ok === false ? "A scratch on the left door" : ""} />
          {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
          <Button type="submit" size="lg" className="w-full" loading={busy}>Send</Button>
        </form>
      </Modal>
    </div>
  );
}
