import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, CornerUpLeft, Inbox, Mail, MailOpen, MessageCircle, Pencil, Phone, Send, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as messageApi from "../../api/message.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import { Initials } from "../../components/admin/Detail.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import Button from "../../components/ui/Button.jsx";
import Input from "../../components/ui/Input.jsx";
import RowActions from "../../components/ui/RowActions.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import EmptyState, { ErrorState } from "../../components/ui/EmptyState.jsx";
import useListParams from "../../hooks/useListParams.js";
import { getErrorMessage } from "../../utils/errors.js";
import { useLive } from "../../live/live.js";

const time = (value) => new Date(value).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const daysAgo = (value) => Math.round((new Date().setHours(0, 0, 0, 0) - new Date(value).setHours(0, 0, 0, 0)) / 86400000);
// In the list: the time today, then "Yesterday", then the date
const shortWhen = (value) => {
  const ago = daysAgo(value);
  return ago === 0 ? time(value) : ago === 1 ? "Yesterday" : new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};
const when = (value) => {
  const ago = daysAgo(value);
  return `${ago === 0 ? "Today" : ago === 1 ? "Yesterday" : new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}, ${time(value)}`;
};
const initials = (name = "") => name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
const waNumber = (phone) => { const d = phone.replace(/\D/g, ""); return d.length === 10 ? `91${d}` : d; };
const quick = "inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-lg bg-stone-100 px-3 pt-0.5 text-sm font-bold text-stone-900 transition-colors hover:bg-amber-400";
const arrow = "grid size-11 place-items-center rounded-lg text-stone-900 transition-colors enabled:hover:bg-amber-400 disabled:opacity-30";

// Inbox for messages sent from the Contact page. Big screens: list on the left, conversation on the right, both as high as the window.
// Phones and tablets: the list first, and an opened message takes the whole page.
export default function MessageList() {
  const list = useListParams(12);
  const [search, setSearch] = useSearchParams();
  const openId = search.get("open") || "";
  const status = list.get("status");

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [current, setCurrent] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [editSubject, setEditSubject] = useState(false);
  const [sending, setSending] = useState(false);
  const [stats, setStats] = useState(null);
  const drafts = useRef({}); // answers that were started but not sent, by message
  const talk = useRef(null), answer = useRef(null), listTop = useRef(0);
  // Opening a message must not load the list again
  const listKey = [list.page, list.limit, status, list.get("search")].join("|");

  const load = useCallback(() => {
    setError("");
    const params = { page: list.page, limit: list.limit };
    if (status) params.status = status;
    if (list.get("search")) params.search = list.get("search");
    messageApi
      .getMessages(params)
      .then(setResult)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [listKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  // How many are in each tab. The number in the side menu follows.
  const count = useCallback(() => {
    messageApi.getMessageStats().then((s) => { setStats(s); window.dispatchEvent(new CustomEvent("messages-changed", { detail: s.new })); }).catch(() => {});
  }, []);
  useEffect(() => { count(); }, [count]);

  // On phones the list and the message share the page: open at the top, go back to the same place in the list
  useLayoutEffect(() => { window.scrollTo(0, openId ? 0 : listTop.current); }, [openId]);

  // A long conversation opens at the newest message
  useLayoutEffect(() => { if (talk.current) talk.current.scrollTop = talk.current.scrollHeight; }, [current]);

  // The answer box grows with the text
  useLayoutEffect(() => {
    const box = answer.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight + 4, 260)}px`;
  }, [body, current]);

  // Open the chosen message (this also marks it as read on the server)
  useEffect(() => {
    if (!openId) return setCurrent(null);
    let live = true;
    setCurrent(null);
    setDetailLoading(true);
    messageApi
      .getMessage(openId)
      .then(({ message }) => {
        if (!live) return;
        setCurrent(message);
        setSubject(`Re: your message to us (${message.topic})`);
        setEditSubject(false);
        setBody(drafts.current[message._id] || "");
        count();
        setResult((r) => r && { ...r, items: r.items.map((m) => (m._id === message._id ? { ...m, status: message.status } : m)) });
      })
      .catch((err) => {
        if (!live) return;
        toast.error(getErrorMessage(err));
        select("");
      })
      .finally(() => live && setDetailLoading(false));
    return () => { live = false; };
  }, [openId]); // eslint-disable-line react-hooks/exhaustive-deps

  // A new message, or the customer wrote again while this page is open
  const openNow = useRef("");
  openNow.current = openId;
  useLive(["messages"], async () => {
    if (openId) await messageApi.getMessage(openId).then(({ message }) => openNow.current === openId && setCurrent((old) => (old?.replies?.length === message.replies.length && old.status === message.status ? old : message))).catch(() => {});
    load();
    count();
  });

  function select(id) {
    if (id && !openId) listTop.current = window.scrollY;
    setSearch((current) => {
      const next = new URLSearchParams(current);
      if (id) next.set("open", id);
      else next.delete("open");
      return next;
    }, { replace: !id || !!openId }); // the phone's back button returns to the list
  }

  function write(text) {
    drafts.current[current._id] = text;
    setBody(text);
  }

  async function sendReply(e) {
    e.preventDefault();
    if (body.trim().length < 2) { answer.current.focus(); return toast.error("Write your answer first"); }
    setSending(true);
    try {
      const { message } = await messageApi.replyToMessage(current._id, { subject: subject.trim() || undefined, body: body.trim() });
      setCurrent(message);
      write("");
      toast.success(`Answer sent to ${message.email}`);
      load();
      count();
      requestAnimationFrame(() => talk.current?.lastElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  async function toggleRead() {
    const next = current.status === "new" ? "read" : "new";
    try {
      const { message } = await messageApi.setMessageStatus(current._id, next);
      setCurrent(message);
      load();
      count();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function remove() {
    if (!window.confirm(`Delete the message from ${current.name}? This cannot be undone.`)) return;
    try {
      await messageApi.deleteMessage(current._id);
      toast.success("Message deleted");
      select("");
      load();
      count();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const items = result?.items || [];
  const tabs = [
    { value: "", label: "All" },
    { value: "new", label: "Not read", waits: stats?.new },
    { value: "read", label: "Read" },
    { value: "replied", label: "Replied" },
  ];

  return (
    <div className="lg:flex lg:h-[calc(100dvh-5.25rem)] lg:min-h-[600px] lg:flex-col">
      <div className={`mb-4 sm:mb-6 ${openId ? "hidden lg:block" : ""}`}>
        <PageHeader title="Messages" description="What people wrote on the website. Your answer goes to them by email and as a notification." />
      </div>

      {error ? (
        <ErrorState title="Could not load messages" text={error} onRetry={load} />
      ) : (
        <div className="overflow-hidden rounded-3xl bg-white lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[400px_minmax(0,1fr)]">
          {/* List */}
          <section aria-label="Messages" className={`min-h-0 flex-col lg:flex lg:border-r-2 lg:border-stone-100 ${openId ? "hidden" : "flex"}`}>
            <div className="space-y-2.5 border-b-2 border-stone-100 p-3 sm:p-4">
              <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search messages" label="Search messages" />
              <Tabs label="Message status" tabs={tabs} value={status} onChange={(value) => list.setFilter("status", value)} className="!w-full !bg-stone-100 *:!grow *:!gap-1.5 *:!px-1.5 *:max-xl:!text-[15px] *:max-sm:!text-[13px]" />
            </div>

            <div className="min-h-0 flex-1 lg:overflow-y-auto">
              {loading && !result ? (
                <div>{[0, 1, 2, 3, 4].map((i) => <div key={i} className="flex gap-3.5 p-4"><Skeleton className="size-11 shrink-0" /><div className="flex-1"><Skeleton className="h-4 w-1/2" /><Skeleton className="mt-3 h-3 w-full" /></div></div>)}</div>
              ) : items.length === 0 ? (
                <EmptyState icon={Inbox} title="No messages" text={status || list.get("search") ? "Nothing matches. Try another tab or word." : "Messages from the Contact page will appear here."} />
              ) : (
                <ul className={`space-y-1 p-2 transition-opacity ${loading ? "opacity-50" : ""}`}>
                  {items.map((m) => {
                    const active = m._id === openId, unread = m.status === "new";
                    return (
                      <li key={m._id}>
                        <button type="button" onClick={() => select(m._id)} aria-current={active || undefined}
                          className={`flex w-full gap-3 rounded-2xl p-3 text-left transition-colors ${active ? "bg-amber-400" : "hover:bg-stone-100"}`}>
                          <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-xl pt-0.5 text-sm font-bold ${unread || active ? "bg-stone-900 text-amber-400" : "bg-stone-200 text-stone-600"}`}>{initials(m.name)}</span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-3">
                              <span className={`truncate text-sm text-stone-900 ${unread ? "font-bold" : "font-semibold"}`}>{m.name}</span>
                              <span className={`shrink-0 text-xs ${unread ? "font-bold text-stone-900" : active ? "text-stone-900" : "text-stone-500"}`}>{shortWhen(m.lastAt || m.createdAt)}</span>
                            </span>
                            <span className={`block truncate text-xs ${unread ? "font-bold text-stone-900" : active ? "text-stone-900" : "text-stone-700"}`}>{m.topic}</span>
                            <span className="flex items-center gap-2">
                              {m.status === "replied" && <CornerUpLeft className={`-mt-0.5 size-4 shrink-0 ${active ? "text-stone-900" : "text-emerald-700"}`} role="img" aria-label="Replied" />}
                              <span className={`min-w-0 flex-1 truncate text-xs ${active ? "text-stone-900" : "text-stone-500"}`}>{m.replies?.at(-1)?.body || m.message}</span>
                              {unread && <span className="size-2.5 shrink-0 rounded-full bg-red-600" role="img" aria-label="Not read" />}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {result && result.pages > 1 && (
              <nav aria-label="Pages" className="flex items-center justify-between border-t-2 border-stone-100 px-3 py-1.5 text-sm text-stone-600">
                <button type="button" className={arrow} disabled={result.page <= 1} onClick={() => list.setPage(result.page - 1)} aria-label="Newer messages"><ChevronLeft className="size-5" aria-hidden="true" /></button>
                <span>Page <b className="text-stone-900">{result.page}</b> of <b className="text-stone-900">{result.pages}</b></span>
                <button type="button" className={arrow} disabled={result.page >= result.pages} onClick={() => list.setPage(result.page + 1)} aria-label="Older messages"><ChevronRight className="size-5" aria-hidden="true" /></button>
              </nav>
            )}
          </section>

          {/* Conversation */}
          <section aria-label="Conversation" className={`min-h-0 min-w-0 flex-col lg:flex ${openId ? "flex" : "hidden"}`}>
            {!openId ? (
              <div className="m-auto max-w-sm p-8 text-center">
                <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-amber-400 text-stone-900"><MailOpen className="size-8" aria-hidden="true" /></span>
                <h2 className="mt-5 text-2xl text-stone-900">Choose a message</h2>
                <p className="mt-1 text-base text-stone-600">{stats?.new ? `${stats.new} ${stats.new === 1 ? "message is" : "messages are"} not read yet.` : "You have read everything."}</p>
              </div>
            ) : detailLoading || !current ? (
              <div className="space-y-5 p-5 sm:p-6"><Skeleton className="h-14 w-2/3" /><Skeleton className="h-40 w-full" /></div>
            ) : (
              <>
                <header className="border-b-2 border-stone-100 p-3 sm:p-4">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <button type="button" onClick={() => select("")} className="grid size-11 shrink-0 place-items-center rounded-lg text-stone-900 hover:bg-stone-100 lg:hidden" aria-label="All messages"><ArrowLeft className="size-6" aria-hidden="true" /></button>
                    <span className="max-sm:hidden"><Initials name={current.name} /></span>
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-xl leading-tight text-stone-900">{current.name}</h2>
                      <p className="truncate text-xs text-stone-600">{current.topic}</p>
                    </div>
                    <span className="max-sm:hidden"><StatusBadge status={current.status} /></span>
                    <RowActions actions={[
                      { label: current.status === "new" ? "Mark as read" : "Mark as not read", icon: current.status === "new" ? MailOpen : Mail, onClick: toggleRead },
                      { label: "Delete message", icon: Trash2, danger: true, onClick: remove },
                    ]} />
                  </div>
                  <div className={`mt-3 grid gap-2 sm:flex ${current.phone ? "grid-cols-2" : ""}`}>
                    {current.phone && <a href={`tel:${current.phone}`} className={`${quick} sm:shrink-0`}><Phone className="size-4 shrink-0" aria-hidden="true" /> <span className="xl:hidden">Call</span><span className="max-xl:hidden">{current.phone}</span></a>}
                    {current.phone && <a href={`https://wa.me/${waNumber(current.phone)}`} target="_blank" rel="noreferrer" className={`${quick} sm:shrink-0`}><MessageCircle className="size-4 shrink-0" aria-hidden="true" /> WhatsApp</a>}
                    <a href={`mailto:${current.email}`} className={`${quick} max-sm:col-span-full`}><Mail className="size-4 shrink-0" aria-hidden="true" /> <span className="truncate">{current.email}</span></a>
                  </div>
                </header>

                <div ref={talk} tabIndex={0} aria-label="Messages in this conversation" className="min-h-0 flex-1 space-y-5 bg-stone-50 p-4 sm:p-6 lg:overflow-y-auto">
                  <div className="max-w-[92%] sm:max-w-[80%]">
                    <div className="rounded-2xl rounded-tl-[4px] border border-stone-200 bg-white px-4 py-3.5 text-base leading-relaxed break-words whitespace-pre-wrap text-stone-900">{current.message}</div>
                    <p className="mt-1.5 text-xs text-stone-500">{when(current.createdAt)}</p>
                  </div>
                  {current.replies?.map((r) => r.fromCustomer ? (
                    <div key={r._id} className="w-fit max-w-[92%] sm:max-w-[80%]">
                      <div className="rounded-2xl rounded-tl-[4px] border border-stone-200 bg-white px-4 py-3.5 text-base leading-relaxed break-words whitespace-pre-wrap text-stone-900">{r.body}</div>
                      <p className="mt-1.5 text-xs text-stone-500">{current.name}, {when(r.sentAt)}</p>
                    </div>
                  ) : (
                    <div key={r._id} className="ml-auto w-fit max-w-[92%] sm:max-w-[80%]">
                      <div className="rounded-2xl rounded-tr-[4px] bg-amber-200 px-4 py-3.5 text-base leading-relaxed break-words whitespace-pre-wrap text-stone-900">{r.body}</div>
                      <p className="mt-1.5 text-right text-xs text-stone-500">{r.sentBy?.name || "You"}, {when(r.sentAt)}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={sendReply} className="border-t-2 border-stone-100 p-3 sm:p-4">
                  {editSubject
                    ? <Input label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} autoFocus className="mb-3" />
                    : <button type="button" onClick={() => setEditSubject(true)} className="mb-1 flex min-h-11 max-w-full items-center gap-2 text-left text-xs text-stone-600 hover:text-stone-900"><span className="truncate">Subject: <b className="text-stone-900">{subject}</b></span><Pencil className="size-4 shrink-0" aria-hidden="true" /><span className="sr-only">Change the subject</span></button>}
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
                    <textarea ref={answer} rows={2} value={body} onChange={(e) => write(e.target.value)} maxLength={5000} aria-label={`Your answer to ${current.name}`} placeholder={`Write to ${current.name.split(" ")[0]}`} className="field min-w-0 resize-none sm:flex-1" />
                    <Button type="submit" size="lg" loading={sending} disabled={!body.trim()}><Send className="size-5" aria-hidden="true" /> <span>Send<span className="lg:max-xl:sr-only"> answer</span></span></Button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
