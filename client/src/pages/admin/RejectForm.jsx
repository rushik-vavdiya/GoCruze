import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import * as adminApi from "../../api/admin.api.js";
import * as documentApi from "../../api/document.api.js";
import Section from "../../components/admin/Section.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import Button from "../../components/ui/Button.jsx";
import { getErrorMessage } from "../../utils/errors.js";

const kinds = {
  driver: { list: "/admin/drivers", back: "Back to drivers", title: "Reject driver", done: "Driver rejected", load: (id) => adminApi.getDriver(id).then((r) => r.driver?.name), send: adminApi.rejectDriver },
  document: { list: "/admin/documents", back: "Back to documents", title: "Reject document", done: "Document rejected", load: (id) => documentApi.getDocument(id).then((r) => r.document?.kind), send: documentApi.rejectDocument },
};

// Admin page to reject a driver or a document with a reason the customer will see.
// /admin/drivers/:id/reject  and  /admin/documents/:id/reject
export default function RejectForm({ kind }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const k = kinds[kind];
  const [who, setWho] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => { k.load(id).then((name) => setWho(name || "")).catch(() => {}); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e) {
    e.preventDefault();
    if (reason.trim().length < 3) return setError("Please write a reason");
    setSaving(true);
    try {
      await k.send(id, reason.trim());
      toast.success(k.done);
      navigate(k.list);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const actions = (
    <div className="flex gap-2">
      <Button variant="secondary" onClick={() => navigate(k.list)}>Cancel</Button>
      <Button type="submit" variant="danger" loading={saving}>Reject</Button>
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-3xl">
      <Link to={k.list} className="inline-flex min-h-11 items-center gap-1.5 text-[13px] text-stone-500 hover:text-stone-900"><ArrowLeft className="size-3.5" aria-hidden="true" /> {k.back}</Link>
      <div className="mt-3 flex flex-col gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl leading-tight tracking-tight text-stone-900 sm:text-5xl">{k.title}</h1>
          <p className="mt-1 text-sm text-stone-500">{who ? `${who}: ` : ""}the person will see this reason.</p>
        </div>
        {actions}
      </div>
      <div className="mt-6">
        <Section title="Reason">
          <Textarea label="Why is it rejected? *" rows={5} value={reason} onChange={(e) => { setReason(e.target.value); setError(""); }} error={error} placeholder="The licence photo is not clear." autoFocus />
        </Section>
      </div>
      <div className="mt-6 flex justify-end border-t border-stone-200 pt-6">{actions}</div>
    </form>
  );
}
