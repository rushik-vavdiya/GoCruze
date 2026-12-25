import { useCallback, useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import * as agreementApi from "../api/agreement.api.js";
import * as bookingApi from "../api/booking.api.js";
import { getCar } from "../api/car.api.js";
import TermsDialog from "../components/agreement/TermsDialog.jsx";
import DatePicker from "../components/ui/DatePicker.jsx";
import { useAuth } from "../context/AuthContext.js";
import { showDay, timeText, today } from "../storefront/fleet.js";
import { ACCEPT, fileError } from "../storefront/forms.jsx";
import { getErrorCode, getErrorMessage } from "../utils/errors.js";
import { formatRupees } from "../utils/format.js";
import { smallPaper } from "../utils/papers.js";
import { TIMES, tripPrice } from "../utils/tripPrice.js";
import ChatText from "./ChatText.jsx";

const WAYS = { self: "Self drive", driver: "With driver" };
const dayOf = (value) => String(value).slice(0, 10);

// when an answer changes, these answers have to be given again
const CLEARS = {
  way: ["plan", "km", "licence", "idProof", "agreed"],
  plan: ["km"],
  from: ["to"],
};

function planText(plan) {
  const least = plan.minimumBlockPaise ? `, minimum ${formatRupees(plan.minimumBlockPaise)}` : "";
  const driver = plan.allowancePaise ? ` + ${formatRupees(plan.allowancePaise)} driver allowance a day` : "";
  return `${formatRupees(plan.ratePaise)} ${plan.pricingType === "daily" ? "a day" : `per km${least}`}${driver}`;
}

function carInfo(car, plans) {
  return [
    `**${car.displayName}** (${car.year})`,
    `- **Type:** ${car.categoryId?.name || "Car"}, ${car.seats} seats`,
    `- **Engine:** ${car.fuel}, ${car.transmission}`,
    car.locationId?.name && `- **Pickup point:** ${car.locationId.name}`,
    car.features?.length > 0 && `- **Included:** ${car.features.join(", ")}`,
    "**Prices**",
    ...plans.map((p) => `- **${WAYS[p.drivingOption]}:** ${planText(p)}`),
  ].filter(Boolean).join("\n");
}

function doneText(booking, car) {
  const self = booking.drivingOption === "self";
  return [
    "**We got your booking!**",
    `- **Reference:** ${booking._id.slice(-6).toUpperCase()}`,
    `- **Car:** ${car.displayName}`,
    `- **Dates:** ${showDay(booking.startDate)} to ${showDay(booking.endDate)}`,
    `- **Pickup time:** ${timeText(booking.pickupTime)}`,
    `- **${booking.pricingType === "daily" ? "Total" : "Estimate"}:** ${formatRupees(booking.estimatedPaise)}`,
    "**What happens next**",
    self ? "1. We check your licence and ID." : "1. We choose your driver and send you a message.",
    self ? "2. We bring the car to your address." : "2. Your driver picks you up at your address.",
    "3. You pay at our office.",
  ].join("\n");
}

// Books one car inside the chat, one question at a time.
// The answers are kept in Chatbot.jsx, so they are not lost when the chat is closed or the customer signs in.
export default function ChatBooking({ carId, answers, setAnswers, onDone, onCancel, onSignIn, avatar }) {
  const { user } = useAuth();
  const [car, setCar] = useState(null);
  const [booked, setBooked] = useState([]);
  const [terms, setTerms] = useState(null);
  const [draft, setDraft] = useState(""); // what is being typed now
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const top = useRef(null);
  const bottom = useRef(null);
  const loaded = !!car;

  const load = useCallback(async () => {
    try {
      const [carData, dates, rules] = await Promise.all([getCar(carId), bookingApi.getBookedDates(carId), agreementApi.getTerms()]);
      setCar(carData.car);
      setBooked(dates.items);
      setTerms(rules.terms);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [carId]);
  useEffect(() => { load(); }, [load]);

  // show a new car from the top, and a started booking at the question that is asked now
  const begun = !!answers.started;
  useEffect(() => {
    if (!loaded) return;
    if (begun) bottom.current.scrollIntoView({ block: "end" });
    else top.current.scrollIntoView({ block: "start" });
  }, [loaded, begun]);

  function openCalendar(toggle) {
    toggle();
    setTimeout(() => bottom.current?.scrollIntoView({ block: "end" }), 50);
  }

  if (!car) {
    return (
      <div className="chatbot-row">
        {avatar}
        <div className="chatbot-group">
          <p className="chatbot-msg" role="status">{error || "Getting the car details…"}</p>
          {error && <div className="chatbot-options"><button type="button" onClick={() => { setError(""); load(); }}>Try again</button><button type="button" onClick={onCancel}>Close</button></div>}
        </div>
      </div>
    );
  }

  const plans = car.plans.filter((p) => p.isActive);
  const ways = Object.keys(WAYS).filter((way) => plans.some((p) => p.drivingOption === way));
  const way = answers.way || ways[0];
  const wayPlans = plans.filter((p) => p.drivingOption === way);
  const plan = wayPlans.find((p) => p.pricingType === answers.plan) || wayPlans[0];
  const canBook = car.availability === "available" && plans.length > 0;
  const rules = terms?.[way];
  const price = tripPrice(plan, answers.from, answers.to, answers.km);

  const isTaken = (date) => booked.some((b) => date >= dayOf(b.startDate) && date <= dayOf(b.endDate));
  // no booked day may be between the pickup and the return
  const isBlocked = (date) => booked.some((b) => dayOf(b.startDate) <= date && dayOf(b.endDate) >= answers.from);

  // every question of this booking, in order. `show` is the customer's answer as text.
  const questions = [
    ways.length > 1 && { name: "way", ask: "How do you want to travel?", show: (v) => WAYS[v] },
    wayPlans.length > 1 && { name: "plan", ask: "Which price plan do you want?", show: () => planText(plan) },
    { name: "from", ask: "When do you need the car?", show: showDay },
    { name: "to", ask: "When will you return it?", show: showDay },
    { name: "time", ask: "What pickup time is good for you?", show: timeText },
    { name: "address", ask: way === "driver" ? "Where should the driver pick you up?" : "Where should we bring the car?", show: (v) => v },
    plan?.pricingType === "perKm" && { name: "km", ask: "About how many km will you drive? You can skip this.", show: (v) => (v ? `${v} km` : "Not sure") },
    way === "self" && { name: "licence", ask: "Please add a photo of your driving licence (front side).", show: () => "Driving licence added" },
    way === "self" && { name: "idProof", ask: "Please add your photo ID: Aadhaar, passport or voter ID.", show: () => "Photo ID added" },
    { name: "share", ask: way === "driver" ? "Share your live location with the driver on the trip day?" : "Share your live location on the first day, so we find you?", show: (v) => (v ? "Yes" : "No") },
    { name: "note", ask: "Any note for us? You can skip this.", show: (v) => v || "No note" },
    { name: "agreed", ask: "Please read and accept the rental agreement.", show: () => "Rental agreement accepted" },
  ].filter(Boolean);

  const isAnswered = (q) => answers[q.name] !== undefined;
  const started = answers.started && !!user;
  const current = questions.find((q) => !isAnswered(q));
  const given = questions.filter(isAnswered);

  function answer(name, value) {
    setAnswers({ ...answers, [name]: value });
    setDraft("");
    setError("");
  }

  // forget these answers, so the chat asks for them again
  function askAgain(names) {
    const next = { ...answers };
    for (const name of names) {
      delete next[name];
      for (const other of CLEARS[name] || []) delete next[other];
    }
    setAnswers(next);
    setDraft("");
  }

  function pickDate(date) {
    if (!date) return;
    const taken = current.name === "to" ? isBlocked(date) : isTaken(date);
    if (taken) setError("This day is already booked. Please choose another one.");
    else answer(current.name, date);
  }

  function sendDraft(event) {
    event.preventDefault();
    const value = draft.trim();
    if (current.name === "address" && value.length < 2) return setError("Please enter the full address.");
    answer(current.name, current.name === "km" ? Number(value) || 0 : value);
  }

  function pickFile(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    const problem = fileError(file);
    if (problem) setError(problem);
    else answer(current.name, file);
  }

  async function book() {
    setBusy(true);
    setError("");
    try {
      const body = {
        carId,
        startDate: answers.from,
        endDate: answers.to,
        drivingOption: way,
        pricingType: plan.pricingType,
        pickupTime: answers.time,
        pickupAddress: answers.address,
        shareLocation: answers.share,
        note: answers.note,
        agreed: true,
        termsVersion: answers.agreed,
      };
      if (answers.km) body.estimatedKm = answers.km;
      if (way === "self") {
        body.licence = await smallPaper(answers.licence);
        body.idProof = await smallPaper(answers.idProof);
      }
      const { booking } = await bookingApi.createBooking(body);
      onDone(doneText(booking, car));
    } catch (err) {
      setBusy(false);
      setError(err.isAxiosError ? getErrorMessage(err) : err.message);
      const code = getErrorCode(err);
      if (code === "CAR_ALREADY_BOOKED") askAgain(["from"]);
      if (code === "AGREEMENT_CHANGED") askAgain(["agreed"]);
      load(); // the free dates or the rules may have changed
    }
  }

  // the buttons or fields for the question that is asked now
  function renderInput() {
    switch (current.name) {
      case "way":
        return <div className="chatbot-options">{ways.map((w) => <button key={w} type="button" onClick={() => answer("way", w)}>{WAYS[w]}</button>)}</div>;
      case "plan":
        return <div className="chatbot-options">{wayPlans.map((p) => <button key={p.pricingType} type="button" onClick={() => answer("plan", p.pricingType)}>{planText(p)}</button>)}</div>;
      case "from":
      case "to": {
        const isReturn = current.name === "to";
        return (
          <div className="chatbot-date">
            <DatePicker
              key={current.name}
              value=""
              min={isReturn ? answers.from : today()}
              rangeStart={isReturn ? answers.from : undefined}
              isDisabled={isReturn ? isBlocked : isTaken}
              onChange={pickDate}
              trigger={({ open, toggle }) => <button type="button" className="chatbot-main" aria-expanded={open} onClick={() => openCalendar(toggle)}>{isReturn ? "Choose return date" : "Choose pickup date"}</button>}
            />
          </div>
        );
      }
      case "time":
        return (
          <select className="chatbot-field" value="" aria-label={current.ask} onChange={(e) => answer("time", e.target.value)}>
            <option value="" disabled>Choose a time</option>
            {TIMES.map((t) => <option key={t} value={t}>{timeText(t)}</option>)}
          </select>
        );
      case "licence":
      case "idProof":
        return <label className="chatbot-file"><input type="file" accept={ACCEPT} onChange={pickFile} />Choose a photo or PDF</label>;
      case "share":
        return <div className="chatbot-options"><button type="button" onClick={() => answer("share", true)}>Yes</button><button type="button" onClick={() => answer("share", false)}>No</button></div>;
      case "agreed":
        return <button type="button" className="chatbot-main" disabled={!rules} onClick={() => setReading(true)}>Read the agreement</button>;
      default: {
        const isKm = current.name === "km";
        const canSkip = current.name !== "address";
        return (
          <form key={current.name} className="chatbot-answer" onSubmit={sendDraft}>
            <input
              className="chatbot-field"
              type={isKm ? "number" : "text"}
              min={isKm ? 0 : undefined}
              max={isKm ? 100000 : undefined}
              maxLength={current.name === "note" ? 500 : 200}
              placeholder={{ address: "House, area and city", km: "250", note: "Type your note" }[current.name]}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label={current.ask}
              autoFocus
            />
            <button type="submit" className="chatbot-main">{canSkip && !draft.trim() ? "Skip" : "Next"}</button>
          </form>
        );
      }
    }
  }

  function renderNow() {
    if (!canBook) return <><p>Sorry, this car cannot be booked right now. Please choose another car.</p><div className="chatbot-options"><button type="button" onClick={onCancel}>Okay</button></div></>;
    if (!answers.started) {
      return <><p>Do you want to book this car now?</p><div className="chatbot-options"><button type="button" onClick={() => answer("started", true)}>Yes, book now</button><button type="button" onClick={onCancel}>Not now</button></div></>;
    }
    if (!user) {
      return <><p>Please sign in first. Your booking stays here and we continue after that.</p><div className="chatbot-options"><button type="button" onClick={() => onSignIn("login")}>Sign in</button><button type="button" onClick={() => onSignIn("register")}>Create account</button></div></>;
    }
    if (current) return <><p>{current.ask}</p>{renderInput()}</>;
    return (
      <>
        <ChatText text={[
          "**Please check your booking**",
          `- **Car:** ${car.displayName}`,
          `- **Travel:** ${WAYS[way]}`,
          `- **Dates:** ${showDay(answers.from)} to ${showDay(answers.to)} (${price.days} ${price.days === 1 ? "day" : "days"})`,
          `- **Pickup:** ${timeText(answers.time)}, ${answers.address}`,
          `- **Price plan:** ${planText(plan)}`,
          `- **${plan.pricingType === "daily" ? "Total" : "Estimate"}:** ${formatRupees(price.total)}`,
          plan.pricingType === "perKm" ? "The final bill depends on the km driven. You pay at our office." : "You pay at our office.",
        ].join("\n")} />
        <button type="button" className="chatbot-main" disabled={busy} onClick={book}>{busy ? "Booking your car…" : "Confirm booking"}</button>
      </>
    );
  }

  return (
    <>
      <div className="chatbot-row" ref={top}>
        {avatar}
        <div className="chatbot-group">
          {car.images?.[0] && <img className="chatbot-photo-big" src={car.images[0].url.replace("/upload/", "/upload/w_640,q_auto,f_auto/")} alt={car.displayName} />}
          <ChatText text={carInfo(car, plans)} />
        </div>
      </div>

      {started && given.map((q) => (
        <div key={q.name} className="chatbot-given">
          <div className="chatbot-row">{avatar}<p className="chatbot-msg">{q.ask}</p></div>
          <button type="button" className="chatbot-me" disabled={busy} title="Change this answer" onClick={() => { setError(""); askAgain([q.name]); }}>
            {q.show(answers[q.name])} <Pencil size={12} aria-label="Change" />
          </button>
        </div>
      ))}

      <div className="chatbot-row" ref={bottom}>
        {avatar}
        <div className="chatbot-group">
          {error && <p className="chatbot-error" role="alert">{error}</p>}
          {renderNow()}
        </div>
      </div>

      <TermsDialog open={reading} onClose={() => setReading(false)} terms={rules} onAccept={() => { setReading(false); answer("agreed", rules.version); }} />
    </>
  );
}
