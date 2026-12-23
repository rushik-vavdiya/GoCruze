import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import * as documentApi from "../api/document.api.js";
import AccountTop from "../storefront/account.jsx";
import { useTitle } from "../storefront/fleet.js";
import { FileDrop } from "../storefront/forms.jsx";
import { Flow, LoadError } from "../storefront/ui.jsx";
import { getErrorMessage } from "../utils/errors.js";

const KINDS = [["licence", "Driving licence", "Front side, clear photo or PDF. Needed for self drive."], ["idProof", "ID proof", "Aadhaar, passport or voter ID. Needed for self drive."]];
const STATE = { pending: ["Waiting for check", " wait"], verified: ["Verified", ""], rejected: ["Not accepted", " off"] };
const STEPS = [["Upload", "Add a clear photo or PDF of each document."], ["We check", "Our team verifies your files, usually within a day."], ["Book and go", "Verified documents work for every self-drive booking."]];

export default function MyDocuments() {
  useTitle("My documents");
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [wrong, setWrong] = useState({});
  const load = useCallback(() => { setError(""); return documentApi.getMyDocuments().then((r) => setItems(r.items.filter((d) => d.ownerType === "user"))).catch((err) => setError(getErrorMessage(err))); }, []);
  useEffect(() => { load(); }, [load]);

  const latest = (kind) => items?.find((d) => d.kind === kind); // the newest comes first
  const upload = async (kind, file, problem) => {
    setWrong((w) => ({ ...w, [kind]: problem }));
    if (!file) return;
    const body = new FormData(), old = latest(kind);
    body.append("ownerType", "user");
    body.append("kind", kind);
    body.append("file", file);
    setBusy(kind);
    try {
      await documentApi.uploadDocument(body);
      if (old && old.reviewStatus !== "verified") await documentApi.deleteDocument(old._id).catch(() => {});
      toast.success("Document uploaded");
      await load();
    } catch (err) {
      setWrong((w) => ({ ...w, [kind]: getErrorMessage(err) }));
    } finally {
      setBusy("");
    }
  };

  const good = KINDS.filter(([k]) => latest(k) && latest(k).reviewStatus !== "rejected").length;
  const checked = KINDS.filter(([k]) => latest(k)?.reviewStatus === "verified").length;
  return (
    <>
      <AccountTop car="swift" scene="swift" title="Upload once, book faster" text="We check your documents before you pick up a self-drive car." />
      <section className="wrap end">
        {error ? <LoadError title="Could not load your documents" text={error} retry={load} /> : !items ? <div className="wait" role="status" aria-label="Loading your documents" /> : (
          <>
            <p className="lead" aria-live="polite" style={{ marginBottom: "1.2rem", fontWeight: 700 }}>{checked === 2 ? "Both documents verified. You can book self-drive cars." : good === 2 ? "Both documents added. You can book self-drive cars." : `${good} of 2 documents added.`}</p>
            <div className="docs">
              {KINDS.map(([kind, title, text]) => {
                const doc = latest(kind), url = doc?.file?.url || "", state = STATE[doc?.reviewStatus];
                return (
                  <section className="panel" key={kind}>
                    <div className="top2"><h2>{title}</h2>{state && <span className={`state${state[1]}`}>{state[0]}</span>}</div>
                    <p>{text}</p>
                    {doc?.reviewStatus === "rejected" && <p className="demo">Reason: {doc.rejectReason || "the file could not be checked"}. Please upload a new file.</p>}
                    {url && <a className="doc-pic" href={url} target="_blank" rel="noreferrer">{url.toLowerCase().includes(".pdf") ? <b>Open your PDF</b> : <img src={url} alt={`Your ${title.toLowerCase()}`} loading="lazy" />}</a>}
                    <FileDrop name={kind} disabled={!!busy} error={wrong[kind]} text={busy === kind ? "Uploading…" : doc ? "Choose a different file" : "Choose a photo or PDF"} hint="JPG, PNG, WEBP or PDF, up to 5 MB" onPick={(file, problem) => upload(kind, file, problem)} />
                  </section>
                );
              })}
            </div>
          </>
        )}
        <p className="hint" style={{ margin: "1.4rem 0" }}>Your files are private and only used to verify your booking. Bring the original licence and ID when you pick up the car.</p>
        <Flow auto steps={STEPS} style={{ marginTop: "4rem" }} />
      </section>
    </>
  );
}
