import { useState } from "react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import { Dialog } from "../../storefront/ui.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import { formatRupees, isStepped, paymentSummary } from "../../utils/format.js";

// Both agreed that the trip is finished. The customer agrees how the car is (the box opens by itself), and one person comes along to pay.
export default function CarReturn({ booking: b, onChange }) {
  const check = b.carCheck, answer = b.carAnswer, sum = paymentSummary(b), self = isStepped(b), name = self ? "Our office" : b.driverId?.name || "Your driver";
  const [closed, setClosed] = useState(""), [again, setAgain] = useState(false); // closed = the check this person already closed the box for
  const [no, setNo] = useState(false), [note, setNote] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const open = again || (!!check && !(self && check.ok) && !answer && closed !== check.at), title = `carT${b._id}`;
  const close = () => { setAgain(false); setClosed(check?.at || ""); setNo(false); setError(""); };

  async function send(agree) {
    if (!agree && note.trim().length < 2) return setError("Tell us what is not right");
    setBusy(true);
    setError("");
    try {
      await bookingApi.answerCar(b._id, { agree, ...(!agree && { note: note.trim() }) });
      toast.success(agree ? "Thank you" : self ? "We told our office" : "We told our office and your driver");
      close();
      await onChange?.();
    } catch (err) { setError(getErrorMessage(err)); } finally { setBusy(false); }
  }

  const says = check && (check.ok ? `${name} says the car is fine.` : `${name} found a problem: ${check.note.replace(/[.!\s]+$/, "")}.`);
  return (
    <div className="meter-box agree">
      <h4>{b.returnedOn ? "The car is back at our office" : "Your trip is finished, the car comes back"}</h4>
      <p>{!check ? `${name} looks at the car now. Please look together.` : <>{says} {check.ok && check.note && `“${check.note}” `}{self && check.ok ? "" : !answer ? "Do you agree?" : answer.agree ? "You agree." : `You do not agree: ${answer.note}`}</>}</p>
      <p>{sum.balance > 0 ? self ? <>Please pay <b>{formatRupees(sum.balance)}</b> at our office.</> : <>One of you comes to our office with the driver and pays <b>{formatRupees(sum.balance)}</b>.</> : sum.back > 0 ? <>You get <b>{formatRupees(sum.back)}</b> back at our office.</> : "Everything is paid."} When our office has the key, your ride is completed and your bill is ready.</p>
      {check && !(self && check.ok) && !answer?.agree && <div className="row"><button type="button" className="btn" onClick={() => setAgain(true)}>{answer ? "Change my answer" : "Answer now"}</button></div>}
      <Dialog open={open} onClose={close} aria-labelledby={title}>
        <h2 id={title} style={{ textAlign: "left" }}>{no ? "What is not right?" : "Do you agree how the car is?"}</h2>
        {!no && <p style={{ textAlign: "left" }}>{says} {check?.ok && check.note}</p>}
        {no && <label className="field" style={{ textAlign: "left" }}><span>Tell us in a few words</span><textarea rows={3} maxLength={300} value={note} onChange={(e) => { setNote(e.target.value); setError(""); }} placeholder="The scratch was there before" /></label>}
        <p className="err" role="alert">{error}</p>
        <div className="row">
          {no ? <><button type="button" className="btn big" disabled={busy} onClick={() => send(false)}>{busy ? "Please wait…" : "Send"}</button><button type="button" className="btn big line" onClick={() => setNo(false)}>Go back</button></>
            : <><button type="button" className="btn big" disabled={busy} onClick={() => send(true)}>{busy ? "Please wait…" : "Yes, I agree"}</button><button type="button" className="btn big line" disabled={busy} onClick={() => setNo(true)}>No</button></>}
        </div>
      </Dialog>
    </div>
  );
}
