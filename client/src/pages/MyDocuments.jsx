import { useEffect, useState } from "react";
import { FileText, Upload } from "lucide-react";
import toast from "react-hot-toast";
import * as documentApi from "../api/document.api.js";
import PageHero from "../components/pages/PageHero.jsx";
import Button from "../components/ui/Button.jsx";
import { getErrorMessage } from "../utils/errors.js";

// The two files a customer needs for a self-drive booking
const KINDS = [
  { kind: "licence", title: "Driving licence", text: "Front side, clear photo or PDF. Needed for self-drive." },
  { kind: "idProof", title: "ID proof", text: "Aadhaar, passport or voter ID. Needed for self-drive." },
];

const badge = {
  pending: "bg-amber-50 text-amber-800",
  verified: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
};
const badgeText = { pending: "Waiting for check", verified: "Verified", rejected: "Rejected" };

const isPdf = (url = "") => url.toLowerCase().includes(".pdf");

// My documents: upload licence and ID proof once, use them for every booking.
export default function MyDocuments() {
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState("");

  const load = () => documentApi.getMyDocuments().then((r) => setItems(r.items.filter((d) => d.ownerType === "user"))).catch(() => setItems([]));
  useEffect(() => { load(); }, []);

  // The newest file of each kind
  const latest = (kind) => (items || []).find((d) => d.kind === kind);

  async function upload(kind, event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type)) return toast.error("File must be JPG, PNG, WEBP or PDF");
    if (file.size > 5 * 1024 * 1024) return toast.error("File must be under 5 MB");

    const body = new FormData();
    body.append("ownerType", "user");
    body.append("kind", kind);
    body.append("file", file);

    setBusy(kind);
    try {
      // Replace the old file of this kind
      const old = latest(kind);
      await documentApi.uploadDocument(body);
      if (old && old.reviewStatus !== "verified") await documentApi.deleteDocument(old._id).catch(() => {});
      toast.success("Document uploaded");
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <PageHero eyebrow="My documents" title="Upload once, book faster." text="We check your documents before you pick up a self-drive car." />
      <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
        <div className="grid gap-6 sm:grid-cols-2">
          {KINDS.map(({ kind, title, text }) => {
            const doc = latest(kind);
            return (
              <section key={kind} className="rounded-3xl border border-stone-200 bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold text-stone-900">{title}</h2>
                  {doc && <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge[doc.reviewStatus]}`}>{badgeText[doc.reviewStatus]}</span>}
                </div>
                <p className="mt-1 text-sm text-stone-500">{text}</p>

                <div className="mt-4 aspect-[4/3] overflow-hidden rounded-2xl bg-stone-100">
                  {!doc ? (
                    <div className="grid h-full place-items-center text-sm text-stone-500">Nothing uploaded yet</div>
                  ) : isPdf(doc.file?.url) ? (
                    <a href={doc.file.url} target="_blank" rel="noreferrer" className="grid h-full place-items-center text-stone-500"><FileText className="size-12" aria-hidden="true" /></a>
                  ) : (
                    <a href={doc.file?.url} target="_blank" rel="noreferrer"><img loading="lazy" src={doc.file?.url} alt={title} className="h-full w-full object-cover" /></a>
                  )}
                </div>

                {doc?.reviewStatus === "rejected" && <p className="mt-3 text-sm text-red-700">Reason: {doc.rejectReason}. Please upload a new file.</p>}

                <label className="mt-4 block">
                  <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={(e) => upload(kind, e)} disabled={busy === kind} />
                  <span className={`inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-stone-900 text-sm font-medium text-white hover:bg-stone-700 ${busy === kind ? "opacity-50" : ""}`}>
                    <Upload className="size-4" aria-hidden="true" /> {busy === kind ? "Uploading..." : doc ? "Upload a new file" : "Upload file"}
                  </span>
                </label>
              </section>
            );
          })}
        </div>
        <p className="mt-6 text-sm text-stone-500">Bring the original licence and ID when you pick up the car.</p>
      </div>
    </>
  );
}
