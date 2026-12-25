import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as agreementApi from "../../api/agreement.api.js";
import { BackLink, Panel } from "../../components/admin/Detail.jsx";
import PageHeader from "../../components/admin/PageHeader.jsx";
import Button from "../../components/ui/Button.jsx";
import { ErrorState } from "../../components/ui/EmptyState.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import { getErrorMessage } from "../../utils/errors.js";

// In the form every rule of a section is one line of text
const toForm = (terms) => terms.sections.map((s) => ({ heading: s.heading, text: s.points.join("\n") }));
const toSections = (form) => form.map((s) => ({ heading: s.heading.trim(), points: s.text.split("\n").map((p) => p.trim()).filter(Boolean) }));

export default function AgreementRules() {
  const [terms, setTerms] = useState(null), [kind, setKind] = useState("self"), [form, setForm] = useState([]), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const load = () => { setError(""); agreementApi.getTerms().then((r) => { setTerms(r.terms); setForm(toForm(r.terms[kind])); }).catch((err) => setError(getErrorMessage(err))); };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const change = (i, key, value) => setForm((f) => f.map((s, n) => (n === i ? { ...s, [key]: value } : s)));
  const changed = terms && JSON.stringify(toSections(form)) !== JSON.stringify(terms[kind].sections.map(({ heading, points }) => ({ heading, points })));
  const open = (next) => {
    if (changed && !window.confirm("Leave without saving your changes?")) return;
    setKind(next);
    setForm(toForm(terms[next]));
  };
  async function save() {
    setBusy(true);
    try {
      const r = await agreementApi.saveTerms(kind, toSections(form));
      setTerms((t) => ({ ...t, [kind]: r.terms }));
      setForm(toForm(r.terms));
      toast.success(`Saved as version ${r.terms.version}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <BackLink to="/admin/agreements">All agreements</BackLink>
      <PageHeader title="Rental rules" description="New bookings must accept the newest version. Agreements already made keep the rules they were made with." />
      {error ? <ErrorState title="Could not load the rules" text={error} onRetry={load} /> : !terms ? <Skeleton className="h-96 w-full rounded-3xl" /> : (
        <>
          <Tabs label="Rental type" value={kind} onChange={open} tabs={[{ value: "self", label: "Self drive" }, { value: "driver", label: "With a driver" }]} />
          <p className="text-sm text-stone-600">Version {terms[kind].version}. Write one rule on each line. Have a lawyer check the wording.</p>
          {form.map((s, i) => (
            <Panel key={i}>
              <div className="flex items-end gap-2">
                <label className="block flex-1 text-sm font-bold text-stone-900">Section {i + 1}<input className="field mt-1.5" value={s.heading} maxLength={120} onChange={(e) => change(i, "heading", e.target.value)} /></label>
                <button type="button" aria-label={`Remove section ${i + 1}`} className="grid size-12 shrink-0 place-items-center rounded-lg text-red-700 hover:bg-red-100" onClick={() => window.confirm(`Remove "${s.heading || "this section"}"?`) && setForm((f) => f.filter((_, n) => n !== i))}><Trash2 className="size-5" aria-hidden="true" /></button>
              </div>
              <textarea aria-label={`Rules of section ${i + 1}`} className="field mt-2 leading-relaxed" rows={Math.min(14, s.text.length / 80 + s.text.split("\n").length)} value={s.text} onChange={(e) => change(i, "text", e.target.value)} />
            </Panel>
          ))}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
            <Button variant="secondary" size="lg" onClick={() => setForm((f) => [...f, { heading: "", text: "" }])}><Plus className="size-5" aria-hidden="true" /> Add section</Button>
            <Button size="lg" loading={busy} disabled={!changed} onClick={save}>Save new version</Button>
          </div>
        </>
      )}
    </div>
  );
}
