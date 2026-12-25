import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, FileSignature, PenLine, Printer } from "lucide-react";
import toast from "react-hot-toast";
import * as agreementApi from "../../api/agreement.api.js";
import AgreementDocument from "../../components/agreement/AgreementDocument.jsx";
import SignaturePad from "../../components/agreement/SignaturePad.jsx";
import { AGREEMENT } from "../../components/agreement/words.js";
import { BackLink, Check, Panel } from "../../components/admin/Detail.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import Button from "../../components/ui/Button.jsx";
import { ErrorState } from "../../components/ui/EmptyState.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { useAuth } from "../../context/AuthContext.js";
import { getErrorMessage } from "../../utils/errors.js";

// One agreement: review every rule, sign for the company, print it, collect the customer's signature
export default function AgreementDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [agreement, setAgreement] = useState(null), [error, setError] = useState(""), [busy, setBusy] = useState("");
  const [name, setName] = useState(user.name), [office, setOffice] = useState(""), [theirs, setTheirs] = useState(""), [read, setRead] = useState(false), [again, setAgain] = useState(false);

  // The saved company signature is filled in. undefined = still loading
  const [company, setCompany] = useState(undefined), [keep, setKeep] = useState(false);
  useEffect(() => {
    agreementApi.getCompanySign().then((r) => { setCompany(r.company); if (r.company) setName(r.company.name); }).catch(() => setCompany(null));
  }, []);

  const load = useCallback(() => { setError(""); agreementApi.getAgreement(id).then((r) => setAgreement(r.agreement)).catch((err) => setError(getErrorMessage(err))); }, [id]);
  useEffect(() => { load(); }, [load]);

  async function send(what, request, done) {
    setBusy(what);
    try {
      const r = await request();
      setAgreement(r.agreement);
      setAgain(false);
      toast.success(done);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy("");
    }
  }

  if (error) return <div className="space-y-4"><BackLink to="/admin/agreements">All agreements</BackLink><ErrorState title="Could not load this agreement" text={error} onRetry={load} /></div>;
  if (!agreement) return <Skeleton className="h-96 w-full rounded-3xl" />;
  const { status } = agreement, officeDone = !!agreement.office?.signedAt;
  const officeForm = status !== "signed" && status !== "void" && (!officeDone || again);

  return (
    <div className="space-y-3">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <BackLink to="/admin/agreements">All agreements</BackLink>
        <span className="flex flex-wrap items-center gap-2.5">
          <StatusBadge status={AGREEMENT[status][0]} label={AGREEMENT[status][1]} />
          <Button to={`/admin/bookings/${id}`} variant="secondary">Open booking</Button>
          <Button onClick={() => window.print()}><Printer className="size-5" aria-hidden="true" /> Print</Button>
        </span>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <AgreementDocument agreement={agreement} />
        <aside className="no-print space-y-3 xl:sticky xl:top-4">
          <Panel title="Steps">
            <ul className="space-y-2.5">
              <Check tone={agreement.acceptedAt ? "ok" : "warn"}>{agreement.acceptedAt ? "Customer accepted the rules online" : "Not accepted online (older booking)"}</Check>
              <Check tone={officeDone ? "ok" : "warn"}>Office signature</Check>
              <Check tone={status === "signed" ? "ok" : "warn"}>Customer signature</Check>
            </ul>
          </Panel>

          {officeForm && (
            <Panel title="1. Sign for the company" description="The booking details are written into the document when you sign.">
              <label className="mb-3 block text-sm font-bold text-stone-900">Your name<input className="field mt-1.5 font-normal" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /></label>
              {company !== undefined && <SignaturePad label="Your signature" initial={company?.signature} onChange={setOffice} />}
              <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-sm text-stone-900"><input type="checkbox" className="size-5 accent-stone-900" checked={keep} onChange={(e) => setKeep(e.target.checked)} /> Keep this as the company signature</label>
              <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-sm text-stone-900"><input type="checkbox" className="size-5 accent-stone-900" checked={read} onChange={(e) => setRead(e.target.checked)} /> I have reviewed all the conditions</label>
              <Button size="lg" className="mt-2 w-full" loading={busy === "office"} disabled={!read || !office || name.trim().length < 2} onClick={() => send("office", async () => {
                const body = { name: name.trim(), signature: office };
                const result = await agreementApi.officeSign(id, body);
                if (keep) setCompany((await agreementApi.saveCompanySign(body)).company);
                return result;
              }, "Agreement generated")}><FileSignature className="size-5" aria-hidden="true" /> Generate agreement</Button>
            </Panel>
          )}

          {status === "issued" && !again && (
            <Panel title="2. Collect the customer's signature" description="Let the customer sign here, or print it and sign on paper.">
              <SignaturePad label="Customer signature" onChange={setTheirs} />
              <Button size="lg" className="mt-3 w-full" loading={busy === "screen"} disabled={!theirs} onClick={() => send("screen", () => agreementApi.customerSign(id, { method: "screen", signature: theirs }), "Signature saved")}><PenLine className="size-5" aria-hidden="true" /> Save signature</Button>
              <Button size="lg" variant="secondary" className="mt-2 w-full" loading={busy === "paper"} onClick={() => window.confirm("Did the customer sign the printed copy?") && send("paper", () => agreementApi.customerSign(id, { method: "paper" }), "Marked as signed on paper")}>They signed the printed copy</Button>
              <button type="button" className="mt-2 min-h-11 text-sm font-bold underline underline-offset-4" onClick={() => { setAgain(true); setOffice(""); setRead(false); setKeep(false); }}>Sign for the company again</button>
            </Panel>
          )}

          {status === "signed" && <Panel title="Done"><p className="flex items-center gap-2 text-sm text-stone-900"><CheckCircle2 className="size-5 text-emerald-700" aria-hidden="true" /> Both sides have signed. Print a copy for the customer.</p></Panel>}
          {status === "void" && <Panel title="Booking cancelled"><p className="text-sm text-stone-900">Nothing needs to be signed.</p></Panel>}
        </aside>
      </div>
    </div>
  );
}
