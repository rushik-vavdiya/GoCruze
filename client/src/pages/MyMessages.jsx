import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import * as messageApi from "../api/message.api.js";
import AccountTop from "../storefront/account.jsx";
import { useTitle } from "../storefront/fleet.js";
import { Arrow, LoadError, Notice } from "../storefront/ui.jsx";
import { getErrorMessage } from "../utils/errors.js";

const day = (v) => new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const when = (v) => new Date(v).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const lastOf = (m) => m.replies.at(-1);
const stateOf = (m) => (!m.seen ? "New answer" : lastOf(m) && !lastOf(m).fromCustomer ? "Answered" : "Waiting for an answer");

// One conversation: the first message, all answers, and a box to write again
function Talk({ id, onChange, back }) {
  const [talk, setTalk] = useState(null), [error, setError] = useState("");
  const [text, setText] = useState(""), [busy, setBusy] = useState(false), [failed, setFailed] = useState("");
  const end = useRef(null);
  const load = useCallback(() => { setError(""); return messageApi.openMyMessage(id).then(({ message }) => { setTalk(message); onChange(message); }).catch((err) => setError(getErrorMessage(err))); }, [id, onChange]);
  useEffect(() => { load(); window.addEventListener("notified", load); return () => window.removeEventListener("notified", load); }, [load]);
  const count = talk?.replies.length;
  useEffect(() => { const box = end.current; if (box) box.scrollTop = box.scrollHeight; }, [count]);

  async function send(e) {
    e.preventDefault();
    if (text.trim().length < 2) return setFailed("Write your message first");
    setBusy(true); setFailed("");
    try {
      const { message } = await messageApi.answerMyMessage(id, text.trim());
      setTalk(message); onChange(message); setText("");
    } catch (err) { setFailed(getErrorMessage(err)); } finally { setBusy(false); }
  }

  if (error && !talk) return <LoadError title="Could not open this message" text={error} retry={load} />;
  if (!talk) return <div className="wait" role="status" aria-label="Loading your message" />;
  return (
    <>
      <header><button type="button" className="msg-back" onClick={back} aria-label="All messages"><Arrow back /></button><h2>{talk.topic}</h2></header>
      <ol className="talk" ref={end} tabIndex={0} aria-label="Conversation">
        <li className="mine"><p>{talk.message}</p><small>You, {when(talk.createdAt)}</small></li>
        {talk.replies.map((r) => <li key={r._id} className={r.fromCustomer ? "mine" : undefined}><p>{r.body}</p><small>{r.fromCustomer ? "You" : "GoCruze"}, {when(r.sentAt)}</small></li>)}
      </ol>
      <form onSubmit={send}>
        <textarea rows={2} maxLength={3000} aria-label="Write a message" placeholder="Write a message" value={text} onChange={(e) => { setText(e.target.value); setFailed(""); }} />
        <button type="submit" className="btn big" disabled={busy}>{busy ? "Sending…" : "Send"}</button>
        {failed && <p className="err" role="alert">{failed}</p>}
      </form>
    </>
  );
}

// The customer's messages from the Contact page with our answers
export default function MyMessages() {
  useTitle("My messages");
  const [search, setSearch] = useSearchParams(), open = search.get("open") || "";
  const [items, setItems] = useState(null), [error, setError] = useState("");
  const load = useCallback(() => { setError(""); return messageApi.getMyMessages().then((r) => setItems(r.items)).catch((err) => setError(getErrorMessage(err))); }, []);
  useEffect(() => { load(); window.addEventListener("notified", load); return () => window.removeEventListener("notified", load); }, [load]);
  // Phones: the conversation takes the place of the list, so start at its top
  const box = useRef(null), loaded = !!items;
  useEffect(() => { if (open && loaded && window.matchMedia("(max-width:820px)").matches) box.current?.scrollIntoView(); }, [open, loaded]);
  const changed = useCallback((m) => setItems((list) => list?.map((x) => (x._id === m._id ? { ...x, ...m } : x))), []);
  const show = (id) => setSearch(id ? { open: id } : {}, { replace: !id || !!open, preventScrollReset: true });

  return (
    <>
      <AccountTop car="thar" scene="thar" title="My messages" text="Everything you wrote to us, and our answers." />
      <section className="wrap end">
        {error && !items ? <LoadError title="Could not load your messages" text={error} retry={load} /> : !items ? <div className="wait" role="status" aria-label="Loading your messages" /> : !items.length ? (
          <Notice title="No messages yet" text="Ask us anything about cars, trips or prices. Our answer will show here."><Link className="btn big" to="/contact">Write to us</Link></Notice>
        ) : (
          <div ref={box} className={`msgs panel${open ? " opened" : ""}`}>
            <div className="msg-list">
              <ul>{items.map((m) => (
                <li key={m._id}><button type="button" className={m.seen ? undefined : "new"} aria-current={m._id === open || undefined} onClick={() => show(m._id)}>
                  <b>{m.topic}</b><time>{day(m.lastAt || m.createdAt)}</time><span>{lastOf(m)?.body || m.message}</span><small>{stateOf(m)}</small>
                </button></li>
              ))}</ul>
              <Link className="btn line" to="/contact">Write a new message</Link>
            </div>
            <div className="msg-talk">{open ? <Talk key={open} id={open} onChange={changed} back={() => show("")} /> : <p className="msg-none">Choose a message to read our answer.</p>}</div>
          </div>
        )}
      </section>
    </>
  );
}
