import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, FileText, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import * as documentApi from "../../api/document.api.js";
import { Panel } from "./Detail.jsx";
import { getErrorMessage } from "../../utils/errors.js";

const KINDS = [
  ["licence", "Driving licence"],
  ["idProof", "ID proof"],
];
const badge = { pending: "bg-amber-50 text-amber-800", verified: "bg-emerald-50 text-emerald-700", rejected: "bg-red-50 text-red-700" };
const isPdf = (url = "") => url.toLowerCase().includes(".pdf");

// Admin: the customer's licence and ID proof for this booking. Open, verify or reject them.
export default function CustomerDocuments({ userId, selfDrive }) {
  const [items, setItems] = useState(null);

  const load = useCallback(() => {
    if (!userId) return setItems([]);
    documentApi
      .getDocuments({ ownerType: "user", ownerId: userId, limit: 50 })
      .then((r) => setItems(r.items))
      .catch(() => setItems([]));
  }, [userId]);
  useEffect(() => { load(); }, [load]);

  async function verify(doc) {
    try {
      await documentApi.verifyDocument(doc._id);
      toast.success("Document verified");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function reject(doc) {
    const reason = window.prompt("Why is this document rejected?");
    if (!reason) return;
    try {
      await documentApi.rejectDocument(doc._id, reason);
      toast.success("Document rejected");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const latest = (kind) => (items || []).find((d) => d.kind === kind);
  const allGood = KINDS.every(([kind]) => latest(kind)?.reviewStatus === "verified");

  return (
    <Panel
      title="Customer documents"
      description={selfDrive ? "Self drive: check both before handing over the car." : "With driver: documents are optional."}
      aside={items && (selfDrive ? (allGood ? <CheckCircle2 className="size-5 text-emerald-600" aria-label="All verified" /> : <XCircle className="size-5 text-amber-600" aria-label="Not all verified" />) : null)}
    >
      {!items ? (
        <p className="text-sm text-stone-500">Loading...</p>
      ) : (
        <ul className="space-y-4">
          {KINDS.map(([kind, label]) => {
            const doc = latest(kind);
            return (
              <li key={kind} className="rounded-2xl border border-stone-200 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-stone-900">{label}</p>
                  {doc ? <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${badge[doc.reviewStatus]}`}>{doc.reviewStatus}</span> : <span className="text-xs text-red-600">Not uploaded</span>}
                </div>
                {doc && (
                  <>
                    <a href={doc.file?.url} target="_blank" rel="noreferrer" className="mt-3 block aspect-[16/9] overflow-hidden rounded-xl bg-stone-100">
                      {isPdf(doc.file?.url) ? <span className="grid h-full place-items-center text-stone-400"><FileText className="size-10" aria-hidden="true" /></span> : <img src={doc.file?.url} alt={label} className="h-full w-full object-cover" />}
                    </a>
                    {doc.reviewStatus === "rejected" && <p className="mt-2 text-xs text-red-700">Reason: {doc.rejectReason}</p>}
                    {doc.reviewStatus !== "verified" && (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => verify(doc)} className="rounded-full bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700">Verify</button>
                        {doc.reviewStatus !== "rejected" && <button type="button" onClick={() => reject(doc)} className="rounded-full border border-red-300 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">Reject</button>}
                      </div>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
