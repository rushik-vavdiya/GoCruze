import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUp, ImagePlus, MessageCircle, Sparkles, Square, SquarePen, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.js";
import useAuthModal from "../hooks/useAuthModal.js";
import ChatText from "./ChatText.jsx";
import "./chatbot.css";

// The booking steps are fetched when the chat is opened
const loadBooking = () => import("./ChatBooking.jsx");
const ChatBooking = lazy(loadBooking);

const HELLO = { role: "bot", text: "Hello! I am the GoCruze assistant. Ask me about cars or booking, or send me a car photo." };

const SUGGESTIONS = ["Show me all cars", "How do I book a car?", "Wedding convoy packages"];

const PAGE_NAMES = {
  "/cars": "All cars", "/register": "Create account", "/login": "Sign in", "/bookings": "My bookings",
  "/locations": "Pickup points", "/trips": "Trips", "/convoy": "Wedding convoy", "/helicopter": "Helicopter",
  "/drive": "Drive with us", "/faq": "FAQ", "/contact": "Contact us",
};

// typed answers to "Shall I take you there?"
const YES = /^(yes|y|yeah|yep|ok|okay|sure|go|ha|haa|haan)( please)?[.!]*$/i;
const NO = /^(no|n|nope|not now|nahi|na)( thanks)?[.!]*$/i;

// the page the assistant may offer to open: it never opens one without asking
function offer(answer) {
  const car = answer.cars?.find((c) => c.id === answer.open) || (answer.cars?.length === 1 && answer.cars[0]);
  if (car) return { to: `/cars/${car.id}`, label: car.name };
  const page = answer.pages?.[0];
  return page ? { to: page, label: PAGE_NAMES[page] } : null;
}

// make the photo smaller before sending it
async function readPhoto(file) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
}

// The button only brings its own few letters, so the panel's font is fetched when someone heads for it
const loadFont = () => { document.fonts?.load("400 15px Inter"); };

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([HELLO]);
  const [typed, setTyped] = useState(0); // letters of the newest reply shown so far
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [booking, setBooking] = useState(null); // the car being booked in the chat: { carId, answers }
  const { user } = useAuth();
  const { openAuth } = useAuthModal();
  const list = useRef(null);
  const file = useRef(null);
  const input = useRef(null);
  const navigate = useNavigate();
  const path = useLocation().pathname;

  const last = messages[messages.length - 1];
  const typing = last.role === "bot" && typed < last.text.length;

  useEffect(() => { if (open) loadBooking().catch(() => {}); }, [open]);

  // write the newest reply a few letters at a time; long replies go faster
  useEffect(() => {
    if (!open || !typing) return;
    const timer = setTimeout(() => setTyped((n) => n + Math.max(1, Math.ceil(last.text.length / 180))), 20);
    return () => clearTimeout(timer);
  }, [open, typing, typed, last]);

  // always show a new message
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [messages, busy, open, booking]);

  // signed in to finish a booking: show the chat again
  const waiting = !!booking?.answers.started;
  useEffect(() => {
    if (user && waiting) setOpen(true);
  }, [user, waiting]);

  // follow the typing, unless the customer has scrolled up to read
  useEffect(() => {
    const box = list.current;
    if (box && box.scrollHeight - box.scrollTop - box.clientHeight < 140) box.scrollTop = box.scrollHeight;
  }, [typed]);

  // grow the message box with its text
  useEffect(() => {
    const box = input.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight, 110)}px`;
  }, [text, open]);

  function show(next) {
    setTyped(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? Infinity : 0);
    setMessages(next);
  }

  // the customer said yes or no to opening a page
  function answerOffer(yes, said) {
    const { to, label } = last.ask;
    const before = [...messages.slice(0, -1), { ...last, ask: null }, ...(said ? [{ role: "user", text: said }] : [])];
    show([...before, { role: "bot", text: yes ? `Opening ${label} for you.` : "Okay, we will stay here. The link is above if you need it later." }]);
    if (!yes) return;
    navigate(to);
    closeOnPhone();
  }

  // on a phone the chat covers the page
  function closeOnPhone() {
    if (window.matchMedia("(max-width: 640px)").matches) setOpen(false);
  }

  function signIn(view) {
    openAuth(view);
    closeOnPhone();
  }

  // shows the car first, then asks for the details one by one
  function startBooking(carId) {
    setBooking({ carId, answers: {} });
  }

  function endBooking(reply, pages) {
    setBooking(null);
    show([...messages.slice(0, -1), { ...last, ask: null }, { role: "bot", text: reply, pages }]);
  }

  async function send(question, photo) {
    if (busy) return;
    const all = [...messages, { role: "user", text: question }];
    setMessages(all);
    setText("");
    setBusy(true);
    try {
      const response = await fetch("/api/v1/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: all.slice(-10).map((m) => ({ role: m.role, text: m.text.slice(0, 2000) })), photo }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message);
      const answer = body.data;
      if (answer.book) {
        show([...all, { role: "bot", text: answer.reply }]);
        startBooking(answer.book);
      } else {
        const ask = offer(answer);
        show([...all, { role: "bot", text: answer.reply, cars: answer.cars, pages: answer.pages, ask: ask?.to === path ? null : ask }]);
      }
    } catch (error) {
      show([...all, { role: "bot", text: error.message || "Something went wrong. Please try again.", pages: ["/contact"] }]);
    }
    setBusy(false);
  }

  function sendText(event) {
    event?.preventDefault();
    const said = text.trim();
    if (!said || busy) return;
    if (last.ask && (YES.test(said) || NO.test(said))) {
      setText("");
      answerOffer(YES.test(said), said);
    } else send(said);
  }

  function onKeyDown(event) {
    // Enter sends, Shift + Enter makes a new line
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) sendText(event);
  }

  async function sendPhoto(event) {
    const picked = event.target.files[0];
    event.target.value = "";
    if (!picked) return;
    try {
      send("I sent a car photo. Find this car.", await readPhoto(picked));
    } catch {
      show([...messages, { role: "bot", text: "I could not read that photo. Please send a JPG or PNG." }]);
    }
  }

  const avatar = <span className="chatbot-avatar" aria-hidden="true"><Sparkles size={15} /></span>;

  return (
    <div className={path.startsWith("/cars/") ? "chatbot chatbot-up" : "chatbot"}>
      {!open && (
        <button type="button" className="chatbot-open" onPointerEnter={loadFont} onFocus={loadFont} onClick={() => setOpen(true)}>
          <MessageCircle size={20} aria-hidden="true" /> Chat with us
        </button>
      )}
      {open && (
        <div className="chatbot-box" role="dialog" aria-label="GoCruze assistant" onKeyDown={(e) => e.key === "Escape" && e.currentTarget.contains(e.target) && setOpen(false)}>
          <div className="chatbot-head">
            {avatar}
            <div>
              <b>GoCruze Assistant</b>
              <small>{busy ? "Thinking…" : typing ? "Typing…" : "Online"}</small>
            </div>
            <button type="button" aria-label="New chat" title="New chat" disabled={busy} onClick={() => { setBooking(null); show([HELLO]); }}><SquarePen size={18} /></button>
            <button type="button" aria-label="Close chat" title="Close chat" onClick={() => setOpen(false)}><X size={20} /></button>
          </div>

          <div className="chatbot-list" ref={list}>
            {messages.map((message, i) => {
              if (message.role === "user") return <p key={i} className="chatbot-me">{message.text}</p>;
              const writing = i === messages.length - 1 && typing;
              return (
                <div key={i} className="chatbot-row">
                  {avatar}
                  <div className="chatbot-group">
                    <ChatText text={writing ? message.text.slice(0, typed) : message.text} writing={writing} />
                    {!writing && message.cars?.map((car) => (
                      <div key={car.id} className="chatbot-car">
                        <Link to={`/cars/${car.id}`}>
                          {car.image && <img src={car.image.replace("/upload/", "/upload/w_240,q_auto,f_auto/")} alt="" />}
                          <span>
                            <b>{car.name}</b>
                            <small>{car.price ? `Rs ${car.price} a day. ` : ""}{car.place}</small>
                            <em>See car page <ArrowRight size={13} aria-hidden="true" /></em>
                          </span>
                        </Link>
                        {!booking && <button type="button" className="chatbot-main" disabled={busy} onClick={() => startBooking(car.id)}>Book this car</button>}
                      </div>
                    ))}
                    {!writing && message.pages?.length > 0 && (
                      <div className="chatbot-links">
                        {message.pages.map((page) => (
                          <Link key={page} to={page}>{PAGE_NAMES[page]} <ArrowRight size={13} aria-hidden="true" /></Link>
                        ))}
                      </div>
                    )}
                    {!writing && message.ask && !booking && i === messages.length - 1 && (
                      <div className="chatbot-ask">
                        <p>Shall I take you to <Link to={message.ask.to}>{message.ask.label}</Link>?</p>
                        <button type="button" onClick={() => answerOffer(true)}>Yes, take me</button>
                        <button type="button" onClick={() => answerOffer(false)}>No, stay here</button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {booking && !typing && (
              <Suspense fallback={null}>
              <ChatBooking
                key={booking.carId}
                carId={booking.carId}
                answers={booking.answers}
                setAnswers={(answers) => setBooking({ ...booking, answers })}
                onDone={(reply) => endBooking(reply, ["/bookings"])}
                onCancel={() => endBooking("Okay, no problem. Tell me if you want to see another car.")}
                onSignIn={signIn}
                avatar={avatar}
              />
              </Suspense>
            )}
            {busy && (
              <div className="chatbot-row">
                {avatar}
                <div className="chatbot-dots" aria-label="Thinking"><i /><i /><i /></div>
              </div>
            )}
            {messages.length === 1 && !typing && !busy && !booking && (
              <div className="chatbot-suggest">
                {SUGGESTIONS.map((question) => <button key={question} type="button" onClick={() => send(question)}>{question}</button>)}
              </div>
            )}
          </div>

          {/* screen readers hear the whole reply once, not letter by letter */}
          <p className="chatbot-sr" aria-live="polite">{last.role === "bot" ? last.text : ""}</p>

          {booking ? (
            <div className="chatbot-foot">
              <span>{user && waiting ? "Tap an answer to change it." : "Booking a car"}</span>
              <button type="button" onClick={() => endBooking("I stopped this booking. Nothing was booked.")}>Stop booking</button>
            </div>
          ) : (
          <form className="chatbot-form" onSubmit={sendText}>
            <input type="file" accept="image/*" hidden ref={file} onChange={sendPhoto} />
            <button type="button" className="chatbot-photo" disabled={busy} title="Send a car photo" aria-label="Send a car photo" onClick={() => file.current.click()}><ImagePlus size={20} /></button>
            <textarea ref={input} rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown} placeholder="Message GoCruze" maxLength={500} aria-label="Your message" autoFocus />
            {typing && !text.trim() ? (
              <button key="stop" type="button" className="chatbot-send" title="Show the full answer" aria-label="Show the full answer" onClick={() => setTyped(Infinity)}><Square size={13} fill="currentColor" /></button>
            ) : (
              <button key="send" type="submit" className="chatbot-send" title="Send" aria-label="Send" disabled={busy || !text.trim()}><ArrowUp size={19} /></button>
            )}
          </form>
          )}
        </div>
      )}
    </div>
  );
}
