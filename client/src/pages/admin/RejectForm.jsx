import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import * as adminApi from "../../api/admin.api.js";
import * as documentApi from "../../api/document.api.js";
import FormPage from "../../components/admin/FormPage.jsx";
import Reasons, { documentReasons, driverReasons } from "../../components/admin/Reasons.jsx";
import Section from "../../components/admin/Section.jsx";
import { documentKinds } from "../../config/documents.js";
import Textarea from "../../components/ui/Textarea.jsx";
import { getErrorMessage } from "../../utils/errors.js";

const kinds = {
  driver: { list: "/admin/drivers", back: "All drivers", reasons: driverReasons, title: "Reject this driver", done: "Driver rejected", load: (id) => adminApi.getDriver(id).then((r) => r.driver?.name), send: adminApi.rejectDriver },
  document: { list: "/admin/documents", back: "All documents", reasons: documentReasons, title: "Reject this document", done: "Document rejected", load: (id) => documentApi.getDocument(id).then((r) => [documentKinds[r.document?.kind], r.document?.ownerName].filter(Boolean).join(" of ")), send: documentApi.rejectDocument },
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

  return (
    <FormPage back={k.list} backLabel={k.back} title={k.title} text={`${who ? `${who}. ` : ""}The person will see the reason you write here.`}
      onSubmit={submit} saving={saving} saveLabel="Reject" variant="danger">
      <Section title="Why?">
        <Reasons options={k.reasons} value={reason} onPick={(text) => { setReason(text); setError(""); }} />
        <Textarea label="Reason *" rows={4} value={reason} onChange={(e) => { setReason(e.target.value); setError(""); }} error={error} placeholder="The licence photo is not clear." autoFocus />
      </Section>
    </FormPage>
  );
}
