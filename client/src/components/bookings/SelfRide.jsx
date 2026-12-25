import { useState } from "react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import { TEL, showDay, timeText, today } from "../../storefront/fleet.js";
import { FileDrop } from "../../storefront/forms.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import { PAPERS, smallPaper } from "../../utils/papers.js";
import { Ask, Km, Photo } from "./TripDesk.jsx";

const day = (value) => String(value).slice(0, 10);
const STATE = { pending: ["We check it", " wait"], ok: ["Fine", ""], refused: ["Please send again", " off"] };

// Self drive, step 1: the licence and the ID of this booking. The office checks them, that confirms the booking.
function Papers({ b, onChange }) {
  const [busy, setBusy] = useState(""), [wrong, setWrong] = useState({});
  const again = PAPERS.some(([kind]) => b.papers[kind].state === "refused");
  async function send(kind, file, problem) {
    setWrong((w) => ({ ...w, [kind]: problem }));
    if (!file) return;
    setBusy(kind);
    try { await bookingApi.sendPaper(b._id, kind, await smallPaper(file)); toast.success("Photo sent"); await onChange?.(); } catch (err) { setWrong((w) => ({ ...w, [kind]: err.response || err.isAxiosError ? getErrorMessage(err) : err.message })); } finally { setBusy(""); }
  }
  return (
    <div className={`meter-box${again ? " agree" : ""}`}>
      <h4>{again ? "Please send a new photo" : "We check your licence and ID"}</h4>
      <p>{again ? "Our office could not accept this photo. Send a new one, then we can confirm your booking." : "The car is reserved for you. You get a message when your booking is confirmed."}</p>
      <ul className="papers">
        {PAPERS.map(([kind, title]) => {
          const paper = b.papers[kind], [words, look] = STATE[paper.state];
          return (
            <li key={kind}>
              <p><b>{title}</b> <span className={`state${look}`}>{words}</span></p>
              {paper.state === "refused" && <><p>Reason: {paper.note}</p><FileDrop name={kind} disabled={!!busy} error={wrong[kind]} text={busy === kind ? "Sending…" : "Choose a new photo or PDF"} hint="JPG, PNG, WEBP or PDF" onPick={(file, problem) => send(kind, file, problem)} /></>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Step 2: our driver brings the car. The meter photo is taken on this phone or on the phone of the driver.
function GetCar({ b, onChange }) {
  const name = b.deliverId?.name || "Our driver", now = today() >= day(b.startDate);
  return (
    <div className="meter-box">
      <h4>{b.deliverId ? `${name} brings your car` : "We bring the car to you"}</h4>
      <p>{!b.deliverId ? "Your booking is confirmed. We choose soon who brings the car." : <><b>{showDay(b.startDate)}, {timeText(b.pickupTime)}</b> at {b.pickupAddress}</>}</p>
      <ol className="guide">
        <li>Look at the car together. Old scratches? Take photos for yourself.</li>
        <li>Take a photo of the car meter and write the number. {name} can do it on this phone or on their own phone.</li>
        <li>You get the key and drive. {name} leaves.</li>
      </ol>
      {b.deliverId && now && <div className="row"><Ask button="The car is here: add meter photo" look="btn" title="The car meter at the start" text="Do this together with our driver. After this the car is yours." send="I have the car"
        fields={<><Km /><Photo label="Photo of the meter" camera /></>}
        onSend={async (v) => { await bookingApi.handOver(b._id, v.km, v.image); toast.success("Done. Drive safe!"); await onChange?.(); }} /></div>}
    </div>
  );
}

// Step 3: the customer has the car, and tells us when it comes back
function BringBack({ b, onChange }) {
  const [busy, setBusy] = useState(false), late = today() > day(b.endDate), place = b.carId?.locationId?.name;
  async function tell() {
    setBusy(true);
    try { await bookingApi.bringBack(b._id); toast.success("Our office waits for you"); } catch (err) { toast.error(getErrorMessage(err)); } finally { await onChange?.(); setBusy(false); }
  }
  return (
    <div className={`meter-box${late ? " agree" : ""}`}>
      <h4>{b.backAt ? "Our office waits for you" : late ? "Please bring the car back now" : "The car is yours"}</h4>
      <p>{late ? <>It should be back since <b>{showDay(b.endDate)}</b>. Every late day costs extra.</> : <>Bring it back to our office{place ? <> in <b>{place}</b></> : ""} until <b>{showDay(b.endDate)}</b>.</>}</p>
      <ol className="guide">
        <li>Did you pay for fuel? Add the bill below.</li>
        <li>Come to our office. We look at the car and take a photo of the meter.</li>
        <li>You pay, give us the key, and your bill is ready.</li>
      </ol>
      <div className="row">{!b.backAt && <button type="button" className="btn" disabled={busy} onClick={tell}>{busy ? "Please wait…" : "I am bringing the car back"}</button>}<a className="btn line" href={TEL}>Call our office</a></div>
    </div>
  );
}

// What the customer of a self drive does now
export default function SelfRide({ booking: b, onChange }) {
  if (b.agreedAt) return null; // see CarReturn
  if (!b.papersOkAt) return <Papers b={b} onChange={onChange} />;
  return b.tripStartedAt ? <BringBack b={b} onChange={onChange} /> : <GetCar b={b} onChange={onChange} />;
}
