import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, Inbox, Mail, MailOpen, Phone, Send, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as messageApi from "../../api/message.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import Button from "../../components/ui/Button.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import Input from "../../components/ui/Input.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import EmptyState, { ErrorState } from "../../components/ui/EmptyState.jsx";
import useListParams from "../../hooks/useListParams.js";
import { getErrorMessage } from "../../utils/errors.js";

const tabs = [
  { value: "", label: "All" },
  { value: "new", label: "New" },
  { value: "read", label: "Read" },
  { value: "replied", label: "Replied" },
];

const when = (value) =>
  new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

const initials = (name = "") => name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";

// Inbox for messages sent from the Contact page: list on the left, conversation and reply on the right.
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
  const [sending, setSending] = useState(false);
  const queryKey = list.params.toString();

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
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  // Open the chosen message (this also marks it as read on the server)
  useEffect(() => {
    if (!openId) return setCurrent(null);
    setDetailLoading(true);
    messageApi
      .getMessage(openId)
      .then(({ message }) => {
        setCurrent(message);
        setSubject(`Re: your message to us (${message.topic})`);
        setBody("");
        setResult((r) => r && { ...r, items: r.items.map((m) => (m._id === message._id ? { ...m, status: message.status } : m)) });
      })
      .catch((err) => {
        toast.error(getErrorMessage(err));
        select("");
      })
      .finally(() => setDetailLoading(false));
  }, [openId]); // eslint-disable-line react-hooks/exhaustive-deps

  function select(id) {
    setSearch((current) => {
      const next = new URLSearchParams(current);
      if (id) next.set("open", id);
      else next.delete("open");
      return next;
    }, { replace: true });
  }

  async function sendReply(e) {
    e.preventDefault();
    if (body.trim().length < 2) return toast.error("Write a reply first");
    setSending(true);
    try {
      const { message } = await messageApi.replyToMessage(current._id, { subject: subject.trim() || undefined, body: body.trim() });
      setCurrent(message);
      setBody("");
      toast.success(`Reply emailed to ${message.email}`);
      load();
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
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const items = result?.items || [];

  return (
    <div className="space-y-6">
      <PageHeader title="Messages" description="Messages sent from the Contact page. Open one to read it and reply by email." />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs label="Message status" tabs={tabs} value={status} onChange={(value) => list.setFilter("status", value)} />
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by name, email or text" label="Search messages" className="lg:w-80" />
      </div>

      {error ? (
        <ErrorState title="Could not load messages" text={error} onRetry={load} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[380px_minmax(0,1fr)] xl:grid-cols-[420px_minmax(0,1fr)]">
          {/* List */}
          <div className={`${openId ? "hidden lg:block" : ""}`}>
            <div className="overflow-hidden rounded-3xl border border-stone-200/70 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
              {loading ? (
                <div className="space-y-px">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="p-5"><Skeleton className="h-4 w-1/2" /><Skeleton className="mt-3 h-3 w-full" /></div>)}</div>
              ) : items.length === 0 ? (
                <EmptyState icon={Inbox} title="No messages" text={status || list.get("search") ? "Try a different filter." : "Messages from the Contact page will appear here."} />
              ) : (
                <ul className="divide-y divide-stone-100">
                  {items.map((m) => {
                    const active = m._id === openId;
                    const unread = m.status === "new";
                    return (
                      <li key={m._id}>
                        <button type="button" onClick={() => select(m._id)} className={`flex w-full gap-3.5 px-5 py-4 text-left transition ${active ? "bg-amber-50" : "hover:bg-stone-50"}`}>
                          <span className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold ${unread ? "bg-stone-900 text-amber-400" : "bg-stone-100 text-stone-500"}`}>{initials(m.name)}</span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className={`truncate text-sm ${unread ? "font-semibold text-stone-900" : "font-medium text-stone-700"}`}>{m.name}</span>
                              <span className="shrink-0 text-xs text-stone-500">{new Date(m.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                            </span>
                            <span className="mt-0.5 flex items-center gap-2 text-xs text-stone-500">
                              <span className="truncate">{m.topic}</span>
                              {m.status === "replied" && <span className="shrink-0 rounded-full bg-emerald-50 px-1.5 text-xs font-medium text-emerald-700">Replied</span>}
                            </span>
                            <span className="mt-1 line-clamp-2 text-[13px] text-stone-500">{m.message}</span>
                          </span>
                          {unread && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-red-500" aria-label="Unread" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            {result && result.total > 0 && !error && (
              <Pagination className="mt-4" page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} />
            )}
          </div>

          {/* Conversation */}
          <div className={`${openId ? "" : "hidden lg:block"}`}>
            {!openId ? (
              <div className="grid min-h-[28rem] place-items-center rounded-3xl border border-dashed border-stone-300 bg-white/50 p-10 text-center">
                <div>
                  <span className="mx-auto grid size-14 place-items-center rounded-full bg-stone-100 text-stone-400"><MailOpen className="size-7" aria-hidden="true" /></span>
                  <p className="mt-4 font-display text-2xl text-stone-900">Select a message</p>
                  <p className="mt-1 text-sm text-stone-500">Pick one from the list to read it and reply.</p>
                </div>
              </div>
            ) : detailLoading && !current ? (
              <Skeleton className="h-[28rem] w-full rounded-3xl" />
            ) : current ? (
              <article className="overflow-hidden rounded-3xl border border-stone-200/70 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
                <header className="border-b border-stone-100 p-6">
                  <button type="button" onClick={() => select("")} className="mb-4 inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 lg:hidden">
                    <ArrowLeft className="size-4" aria-hidden="true" /> All messages
                  </button>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <span className="grid size-12 place-items-center rounded-full bg-stone-900 font-semibold text-amber-400">{initials(current.name)}</span>
                      <div>
                        <h2 className="text-lg font-semibold text-stone-900">{current.name}</h2>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-500">
                          <a href={`mailto:${current.email}`} className="inline-flex items-center gap-1.5 hover:text-stone-900"><Mail className="size-3.5" aria-hidden="true" />{current.email}</a>
                          {current.phone && <a href={`tel:${current.phone}`} className="inline-flex items-center gap-1.5 hover:text-stone-900"><Phone className="size-3.5" aria-hidden="true" />{current.phone}</a>}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={current.status} />
                      <button type="button" onClick={toggleRead} className="grid size-11 place-items-center rounded-full text-stone-500 hover:bg-stone-100 hover:text-stone-900" aria-label={current.status === "new" ? "Mark as read" : "Mark as unread"} title={current.status === "new" ? "Mark as read" : "Mark as unread"}>
                        {current.status === "new" ? <MailOpen className="size-4.5" /> : <Mail className="size-4.5" />}
                      </button>
                      <button type="button" onClick={remove} className="grid size-11 place-items-center rounded-full text-stone-500 hover:bg-red-50 hover:text-red-700" aria-label="Delete message" title="Delete">
                        <Trash2 className="size-4.5" />
                      </button>
                    </div>
                  </div>
                </header>

                <div className="space-y-5 p-6">
                  <div>
                    <p className="text-xs text-stone-500">{current.topic} · {when(current.createdAt)}</p>
                    <div className="mt-2 rounded-2xl rounded-tl-sm bg-stone-100 p-5 text-[15px] leading-relaxed whitespace-pre-wrap text-stone-800">{current.message}</div>
                  </div>

                  {current.replies?.map((r) => (
                    <div key={r._id} className="ml-auto max-w-[92%]">
                      <p className="text-right text-xs text-stone-500">You{r.sentBy?.name ? ` (${r.sentBy.name})` : ""} · {when(r.sentAt)}</p>
                      <div className="mt-2 rounded-2xl rounded-tr-sm bg-stone-900 p-5 text-[15px] leading-relaxed whitespace-pre-wrap text-stone-100">{r.body}</div>
                    </div>
                  ))}
                </div>

                <form onSubmit={sendReply} className="border-t border-stone-100 bg-stone-50/60 p-6">
                  <p className="text-sm font-semibold text-stone-900">Reply by email to {current.email}</p>
                  <div className="mt-4 space-y-4">
                    <Input label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
                    <Textarea label="Message" rows={6} value={body} onChange={(e) => setBody(e.target.value)} placeholder={`Hi ${current.name.split(" ")[0]},`} />
                  </div>
                  <div className="mt-5 flex justify-end">
                    <Button type="submit" variant="accent" size="lg" loading={sending}>
                      <Send className="size-4" aria-hidden="true" /> Send reply
                    </Button>
                  </div>
                </form>
              </article>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

