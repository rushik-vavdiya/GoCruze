import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Printer } from "lucide-react";
import toast from "react-hot-toast";
import * as agreementApi from "../api/agreement.api.js";
import AgreementDocument from "../components/agreement/AgreementDocument.jsx";
import SignaturePad from "../components/agreement/SignaturePad.jsx";
import { useTitle } from "../storefront/fleet.js";
import { LoadError } from "../storefront/ui.jsx";
import { getErrorMessage } from "../utils/errors.js";

// The customer's rental agreement: read it, sign it after the office, print it
export default function MyAgreement() {
  useTitle("Rental agreement");
  const { id } = useParams();
  const [agreement, setAgreement] = useState(null), [error, setError] = useState(""), [signature, setSignature] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => { setError(""); agreementApi.getAgreement(id).then((r) => setAgreement(r.agreement)).catch((err) => setError(getErrorMessage(err))); }, [id]);
  useEffect(() => { load(); }, [load]);

  async function sign() {
    setBusy(true);
    try {
      const r = await agreementApi.customerSign(id, { method: "screen", signature });
      setAgreement(r.agreement);
      toast.success("Thank you, your signature is saved");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (error) return <LoadError title="Could not load the agreement" text={error} retry={load} />;
  if (!agreement) return <div className="wait" role="status" aria-label="Loading the agreement" />;
  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div className="row no-print"><Link className="btn line" to="/bookings">Back to my trips</Link><button type="button" className="btn" onClick={() => window.print()}><Printer size={18} aria-hidden="true" /> Print</button></div>
      {agreement.status === "issued" && (
        <div className="panel no-print">
          <h2>Your signature is needed</h2>
          <p className="hint">Read the agreement below, then sign here.</p>
          <SignaturePad label="Your signature" onChange={setSignature} />
          <button type="button" className="btn big" disabled={!signature || busy} onClick={sign}>{busy ? "Saving…" : "Sign the agreement"}</button>
        </div>
      )}
      <AgreementDocument agreement={agreement} />
    </div>
  );
}
