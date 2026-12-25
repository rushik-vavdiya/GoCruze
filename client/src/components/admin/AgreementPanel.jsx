import { useEffect, useState } from "react";
import { FileSignature } from "lucide-react";
import * as agreementApi from "../../api/agreement.api.js";
import { AGREEMENT } from "../agreement/words.js";
import Button from "../ui/Button.jsx";
import { Panel } from "./Detail.jsx";
import StatusBadge from "./StatusBadge.jsx";

// On the booking page: where the rental agreement stands
export default function AgreementPanel({ booking, className }) {
  const [status, setStatus] = useState("");
  useEffect(() => { agreementApi.getAgreement(booking._id).then((r) => setStatus(r.agreement.status)).catch(() => {}); }, [booking._id, booking.status]);
  return (
    <Panel title="Rental agreement" className={className} aside={status && <StatusBadge status={AGREEMENT[status][0]} label={AGREEMENT[status][1]} />}>
      <Button to={`/admin/agreements/${booking._id}`} size="lg" variant="secondary" className="w-full"><FileSignature className="size-5" aria-hidden="true" /> {status === "signed" ? "View and print" : "Prepare and sign"}</Button>
    </Panel>
  );
}
