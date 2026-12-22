import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, ExternalLink, FileText, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import * as adminApi from "../../api/admin.api.js";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import { BackLink, Check, Facts, Initials, Panel, showDate } from "../../components/admin/Detail.jsx";
import Button from "../../components/ui/Button.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { ErrorState } from "../../components/ui/EmptyState.jsx";
import { getErrorMessage } from "../../utils/errors.js";

const kindNames = { licence: "Driving licence", idProof: "ID proof", insurance: "Insurance", registration: "Registration", pollution: "Pollution", other: "Other document" };
const isPdf = (url = "") => /\.pdf($|\?)/i.test(url);

// Full review page for one driver application: details, licence checks, documents and the decision.
export default function DriverDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [driver, setDriver] = useState(null);
  const [error, setError] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(() => {
    setError("");
    adminApi.getDriver(id).then((r) => setDriver(r.driver)).catch((err) => setError(getErrorMessage(err)));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function approve() {
    setBusy("approve");
    try {
      const r = await adminApi.approveDriver(id);
      toast.success("Driver approved");
      setDriver((d) => ({ ...d, ...(r.driver || { verification: "verified", rejectReason: "" }) }));
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy("");
    }
  }

  async function reject(e) {
    e.preventDefault();
    if (reason.trim().length < 3) return toast.error("Please write a reason");
    setBusy("reject");
    try {
      await adminApi.rejectDriver(id, reason.trim());
      toast.success("Driver rejected");
      setRejecting(false);
      setReason("");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy("");
    }
  }

  async function changeAvailability(status) {
    try {
      await adminApi.changeDriverStatus(id, status);
      toast.success("Availability changed");
      setDriver((d) => ({ ...d, status }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  if (error) return <div className="space-y-4"><BackLink to="/admin/drivers">All drivers</BackLink><ErrorState title="Could not load this driver" text={error} onRetry={load} /></div>;
  if (!driver) return <div className="space-y-6"><Skeleton className="h-20 w-full rounded-3xl" /><div className="grid gap-6 lg:grid-cols-[1fr_360px]"><Skeleton className="h-96 rounded-3xl" /><Skeleton className="h-72 rounded-3xl" /></div></div>;

  const daysLeft = Math.ceil((new Date(driver.licenceExpiry) - new Date()) / 86400000);
  const docs = driver.documentIds || [];
  const licenceDoc = docs.some((d) => d.kind === "licence");
  const expiryTone = daysLeft < 0 ? "bad" : daysLeft < 60 ? "warn" : "ok";
  const expiryText = daysLeft < 0 ? `Licence expired ${Math.abs(daysLeft)} days ago` : daysLeft < 60 ? `Licence expires soon (${daysLeft} days left)` : `Licence valid for ${daysLeft} more days`;
  const rejected = driver.verification === "rejected";
  const verified = driver.verification === "verified";

  return (
    <div className="space-y-6">
      <BackLink to="/admin/drivers">All drivers</BackLink>

      <header className="flex flex-wrap items-center gap-5 rounded-3xl bg-stone-950 p-6 text-white sm:p-8">
        <Initials name={driver.name} amber className="size-16 text-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium tracking-[0.16em] text-amber-400 uppercase">Driver application</p>
          <h1 className="mt-1 truncate font-display text-4xl leading-tight sm:text-5xl">{driver.name}</h1>
          <p className="mt-1 text-sm text-stone-400">Applied on {showDate(driver.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={driver.verification} />
          {verified && <StatusBadge status={driver.status} />}
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Panel title="Applicant">
            <Facts
              items={[
                ["Full name", driver.name],
                ["Email", driver.userId?.email],
                ["Phone", driver.phone],
                ["Base location", [driver.locationId?.name, driver.locationId?.address?.city].filter(Boolean).join(" · ")],
                ["Experience", `${driver.experienceYears} ${driver.experienceYears === 1 ? "year" : "years"}`],
                ["Applied", showDate(driver.createdAt)],
              ]}
            />
          </Panel>

          <Panel title="Licence check" description="Quick checks to help you decide.">
            <div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <p className="text-xs font-medium tracking-wider text-stone-500 uppercase">Licence number</p>
                <p className="mt-1 font-mono text-2xl tracking-wide text-stone-900">{driver.licenceNumber}</p>
                <p className="mt-1 text-sm text-stone-500">Expires {showDate(driver.licenceExpiry)}</p>
              </div>
            </div>
            <ul className="mt-6 space-y-3 border-t border-stone-100 pt-5">
              <Check tone={expiryTone}>{expiryText}</Check>
              <Check tone={licenceDoc ? "ok" : "bad"}>{licenceDoc ? "Licence file uploaded" : "No licence file uploaded"}</Check>
              <Check tone={driver.phone ? "ok" : "bad"}>{driver.phone ? "Phone number provided" : "No phone number"}</Check>
              <Check tone={driver.experienceYears >= 2 ? "ok" : "warn"}>{driver.experienceYears >= 2 ? `${driver.experienceYears} years of experience` : "Less than 2 years of experience"}</Check>
            </ul>
          </Panel>

          <Panel title="Documents" description={docs.length ? "Open a file to check it in full." : undefined}>
            {docs.length === 0 ? (
              <p className="text-sm text-stone-500">No documents uploaded.</p>
            ) : (
              <ul className="grid gap-5 sm:grid-cols-2">
                {docs.map((doc) => (
                  <li key={doc._id} className="overflow-hidden rounded-2xl border border-stone-200">
                    <a href={doc.file?.url} target="_blank" rel="noreferrer" className="group relative block aspect-[4/3] bg-stone-100">
                      {isPdf(doc.file?.url) ? (
                        <span className="grid h-full place-items-center text-stone-400"><FileText className="size-12" aria-hidden="true" /></span>
                      ) : (
                        <img src={doc.file?.url} alt={kindNames[doc.kind] || doc.kind} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                      )}
                      <span className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/90 text-stone-900 opacity-0 transition group-hover:opacity-100"><ExternalLink className="size-4" aria-hidden="true" /></span>
                    </a>
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <p className="text-sm font-medium text-stone-900">{kindNames[doc.kind] || doc.kind}</p>
                      <StatusBadge status={doc.reviewStatus} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* Decision */}
        <aside className="space-y-6 lg:sticky lg:top-8">
          <Panel title="Decision">
            {verified && (
              <div className="flex gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
                <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
                <p>This driver is approved and can take trips.</p>
              </div>
            )}
            {rejected && (
              <div className="flex gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-900">
                <XCircle className="size-5 shrink-0" aria-hidden="true" />
                <div><p className="font-medium">Rejected</p><p className="mt-0.5">{driver.rejectReason || "No reason given."}</p></div>
              </div>
            )}
            {driver.verification === "pending" && <p className="text-sm text-stone-600">Check the licence and documents, then approve or reject. The applicant sees your reason if you reject.</p>}

            {rejecting ? (
              <form onSubmit={reject} className="mt-5 space-y-3">
                <Textarea label="Reason for rejecting" rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="The licence photo is not clear." autoFocus />
                <div className="flex gap-2">
                  <Button variant="secondary" className="flex-1" onClick={() => setRejecting(false)}>Cancel</Button>
                  <Button type="submit" variant="danger" className="flex-1" loading={busy === "reject"}>Reject</Button>
                </div>
              </form>
            ) : (
              <div className="mt-5 space-y-2">
                {!verified && <Button variant="accent" size="lg" className="w-full" loading={busy === "approve"} onClick={approve}>Approve driver</Button>}
                {!rejected && <Button variant="secondary" size="lg" className="w-full" onClick={() => setRejecting(true)}>Reject application</Button>}
              </div>
            )}
          </Panel>

          {verified && (
            <Panel title="Availability" description="Unavailable drivers cannot be given new trips.">
              <select
                value={driver.status}
                onChange={(e) => changeAvailability(e.target.value)}
                className="h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm capitalize text-stone-800 outline-none focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10"
                aria-label="Availability"
              >
                {["active", "unavailable", "retired"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Panel>
          )}
        </aside>
      </div>
    </div>
  );
}

