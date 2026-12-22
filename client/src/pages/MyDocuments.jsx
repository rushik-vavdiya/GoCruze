import { useEffect, useState } from "react";
import { BadgeCheck, CalendarCheck, CheckCircle2, FileText, IdCard, ShieldCheck, Upload, UploadCloud } from "lucide-react";
import toast from "react-hot-toast";
import * as documentApi from "../api/document.api.js";
import { pageImages } from "../data/images.js";
import PageHero from "../components/pages/PageHero.jsx";
import Button from "../components/ui/Button.jsx";
import { getErrorMessage } from "../utils/errors.js";

// The two files a customer needs for a self-drive booking
const KINDS = [
  { kind: "licence", icon: IdCard, title: "Driving licence", text: "Front side, clear photo or PDF. Needed for self-drive." },
  { kind: "idProof", icon: ShieldCheck, title: "ID proof", text: "Aadhaar, passport or voter ID. Needed for self-drive." },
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

  const done = KINDS.filter(({ kind }) => latest(kind)).length;
  const verified = KINDS.filter(({ kind }) => latest(kind)?.reviewStatus === "verified").length;

  const steps = [
    { icon: UploadCloud, title: "Upload", text: "Add a clear photo or PDF of each document.", on: done > 0 },
    { icon: BadgeCheck, title: "We check", text: "Our team verifies your files, usually within a day.", on: verified > 0 },
    { icon: CalendarCheck, title: "Book and go", text: "Verified documents work for every self-drive booking.", on: verified === KINDS.length },
  ];

  return (
    <>
      <PageHero eyebrow="My documents" title={<>Upload once, <span className="italic text-amber-400">book faster.</span></>} text="We check your documents before you pick up a self-drive car." image={pageImages.documents}>
        <p className="mt-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-white backdrop-blur">
          <CheckCircle2 className={`size-4 ${done === KINDS.length ? "text-emerald-400" : "text-amber-400"}`} aria-hidden="true" />
          {items === null ? "Checking your documents…" : `${done} of ${KINDS.length} uploaded · ${verified} verified`}
        </p>
      </PageHero>

      {/* How it works: overlaps the bottom of the banner */}
      <section className="relative z-10 mx-auto -mt-10 max-w-5xl px-5 sm:px-8">
        <ol className="grid gap-3 rounded-3xl bg-white p-4 shadow-[0_24px_50px_-30px_rgba(28,25,23,0.5)] ring-1 ring-stone-900/5 sm:grid-cols-3 sm:p-5">
          {steps.map(({ icon: Icon, title, text, on }, i) => (
            <li key={title} className="flex items-start gap-3.5 rounded-2xl p-3">
              <span className={`grid size-11 shrink-0 place-items-center rounded-2xl transition ${on ? "bg-amber-400 text-stone-900" : "bg-amber-100 text-amber-700"}`}><Icon className="size-5" aria-hidden="true" /></span>
              <div>
                <p className="text-sm font-semibold text-stone-900">{i + 1}. {title}</p>
                <p className="mt-0.5 text-sm leading-snug text-stone-600">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-14">
        <div className="grid gap-6 sm:grid-cols-2">
          {KINDS.map(({ kind, icon: Icon, title, text }) => {
            const doc = latest(kind);
            return (
              <section key={kind} className="rounded-[2rem] bg-white p-6 shadow-[0_30px_70px_-45px_rgba(28,25,23,0.45)] ring-1 ring-stone-900/5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-700"><Icon className="size-5" aria-hidden="true" /></span>
                    <h2 className="font-display text-2xl text-stone-900">{title}</h2>
                  </div>
                  {doc && <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge[doc.reviewStatus]}`}>{badgeText[doc.reviewStatus]}</span>}
                </div>
                <p className="mt-3 text-sm text-stone-500">{text}</p>

                <div className={`mt-5 aspect-[4/3] overflow-hidden rounded-2xl ${doc ? "bg-stone-100" : "border-2 border-dashed border-stone-200 bg-stone-50"}`}>
                  {!doc ? (
                    <label className="grid h-full cursor-pointer place-items-center px-6 text-center transition hover:bg-amber-50/60">
                      <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={(e) => upload(kind, e)} disabled={busy === kind} />
                      <span>
                        <span className="mx-auto grid size-14 place-items-center rounded-full bg-white text-amber-600 shadow-sm ring-1 ring-stone-900/5"><UploadCloud className="size-6" aria-hidden="true" /></span>
                        <span className="mt-4 block text-sm font-medium text-stone-800">Tap to choose a file</span>
                        <span className="mt-1 block text-xs text-stone-500">JPG, PNG, WEBP or PDF · up to 5 MB</span>
                      </span>
                    </label>
                  ) : isPdf(doc.file?.url) ? (
                    <a href={doc.file.url} target="_blank" rel="noreferrer" className="grid h-full place-items-center text-stone-500"><FileText className="size-12" aria-hidden="true" /></a>
                  ) : (
                    <a href={doc.file?.url} target="_blank" rel="noreferrer"><img loading="lazy" src={doc.file?.url} alt={title} className="h-full w-full object-cover" /></a>
                  )}
                </div>

                {doc?.reviewStatus === "rejected" && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">Reason: {doc.rejectReason}. Please upload a new file.</p>}

                <label className="mt-5 block">
                  <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={(e) => upload(kind, e)} disabled={busy === kind} />
                  <span className={`inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-semibold transition ${doc ? "border border-stone-300 bg-white text-stone-900 hover:border-stone-900" : "bg-amber-400 text-stone-900 hover:bg-amber-300"} ${busy === kind ? "opacity-50" : ""}`}>
                    <Upload className="size-4" aria-hidden="true" /> {busy === kind ? "Uploading..." : doc ? "Upload a new file" : "Upload file"}
                  </span>
                </label>
              </section>
            );
          })}
        </div>
        <p className="mt-8 flex items-start gap-2 text-sm text-stone-500"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-stone-400" aria-hidden="true" />Your files are private and only used to verify your booking. Bring the original licence and ID when you pick up the car.</p>
      </div>
    </>
  );
}
