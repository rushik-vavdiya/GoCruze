import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { FileText } from "lucide-react";
import toast from "react-hot-toast";
import * as adminApi from "../../api/admin.api.js";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import { BackLink, Check, DetailHeader, Facts, Panel, showDate } from "../../components/admin/Detail.jsx";
import Reasons, { driverReasons } from "../../components/admin/Reasons.jsx";
import Choice from "../../components/ui/Choice.jsx";
import Button from "../../components/ui/Button.jsx";
import Textarea from "../../components/ui/Textarea.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { ErrorState } from "../../components/ui/EmptyState.jsx";
import { documentKinds } from "../../config/documents.js";
import { getErrorMessage } from "../../utils/errors.js";

const availability = [{ value: "active", label: "Available" }, { value: "unavailable", label: "Not available" }, { value: "retired", label: "Retired" }];
const isPdf = (url = "") => /\.pdf($|\?)/i.test(url);

// Full review page for one driver application: details, licence checks, documents and the decision.
export default function DriverDetail() {
  const { id } = useParams();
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
  const expiryText = daysLeft < 0 ? `The licence ended ${Math.abs(daysLeft)} days ago` : daysLeft < 60 ? `The licence ends soon, ${daysLeft} days left` : `The licence is valid until ${showDate(driver.licenceExpiry)}`;
  const rejected = driver.verification === "rejected";
  const verified = driver.verification === "verified";

  return (
    <div className="space-y-3">
      <BackLink to="/admin/drivers">All drivers</BackLink>

      <DetailHeader title={driver.name} text={`Wants to drive for you. Sent on ${showDate(driver.createdAt)}.`}>
        {verified ? <StatusBadge status={driver.status} label={availability.find((a) => a.value === driver.status)?.label} /> : <StatusBadge status={driver.verification} />}
      </DetailHeader>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="order-2 min-w-0 space-y-4 xl:order-1">
          <Panel title="Quick check">
            <ul className="space-y-3">
              <Check tone={expiryTone}>{expiryText}</Check>
              <Check tone={licenceDoc ? "ok" : "bad"}>{licenceDoc ? "The licence photo is here" : "The licence photo is missing"}</Check>
              <Check tone={driver.phone ? "ok" : "bad"}>{driver.phone ? "Phone number is given" : "No phone number"}</Check>
              <Check tone={driver.experienceYears >= 2 ? "ok" : "warn"}>{driver.experienceYears >= 2 ? `${driver.experienceYears} years of driving` : "Less than 2 years of driving"}</Check>
            </ul>
          </Panel>

          <Panel title="Documents" description={docs.length ? "Press a photo to see it big." : undefined}>
            {docs.length === 0 ? (
              <p className="text-sm text-stone-600">Nothing was uploaded.</p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {docs.map((doc) => (
                  <li key={doc._id}>
                    <a href={doc.file?.url} target="_blank" rel="noreferrer" className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-xl bg-stone-100 text-stone-600">
                      {isPdf(doc.file?.url) ? <FileText className="size-12" aria-hidden="true" /> : <img src={doc.file?.url} alt={documentKinds[doc.kind] || doc.kind} loading="lazy" className="absolute inset-0 size-full object-cover" />}
                    </a>
                    <div className="flex items-center justify-between gap-3 pt-2.5">
                      <p className="text-sm font-bold text-stone-900">{documentKinds[doc.kind] || doc.kind}</p>
                      <StatusBadge status={doc.reviewStatus} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="About the driver">
            <Facts
              items={[
                ["Phone", driver.phone && <a href={`tel:${driver.phone}`} className="underline underline-offset-4">{driver.phone}</a>],
                ["Email", driver.userId?.email && <a href={`mailto:${driver.userId.email}`} className="break-all underline underline-offset-4">{driver.userId.email}</a>],
                ["Works from", [driver.locationId?.name, driver.locationId?.address?.city].filter(Boolean).join(", ")],
                ["Experience", `${driver.experienceYears} ${driver.experienceYears === 1 ? "year" : "years"}`],
                ["Licence number", driver.licenceNumber],
                ["Licence valid until", showDate(driver.licenceExpiry)],
              ]}
            />
          </Panel>
        </div>

        <aside className="order-1 min-w-0 space-y-4 xl:sticky xl:top-8 xl:order-2">
          <Panel title={verified ? "Approved" : rejected ? "Rejected" : "Your decision"}>
            <p className="text-sm text-stone-900">
              {verified ? "This driver can take trips." : rejected ? driver.rejectReason || "No reason was given." : "Check the licence and the documents, then choose. If you reject, the driver sees your reason."}
            </p>
            {rejecting ? (
              <form onSubmit={reject} className="mt-5">
                <Reasons options={driverReasons} value={reason} onPick={setReason} />
                <Textarea label="Reason *" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="The licence photo is not clear." autoFocus />
                <div className="mt-4 flex gap-2.5">
                  <Button variant="ghost" onClick={() => setRejecting(false)}>Cancel</Button>
                  <Button type="submit" variant="danger" className="flex-1" loading={busy === "reject"}>Reject</Button>
                </div>
              </form>
            ) : (
              <div className="mt-5 grid gap-2.5">
                {!verified && <Button size="lg" loading={busy === "approve"} onClick={approve}>Approve driver</Button>}
                {!rejected && <Button variant="danger" size="lg" onClick={() => setRejecting(true)}>{verified ? "Take back approval" : "Reject"}</Button>}
              </div>
            )}
          </Panel>

          {verified && <Button variant="secondary" size="lg" className="w-full" to={`/admin/driver-work/${id}`}>See work and salary</Button>}

          {verified && (
            <Panel title="Can this driver take trips now?">
              <Choice value={driver.status} onChange={changeAvailability} options={availability} />
            </Panel>
          )}
        </aside>
      </div>
    </div>
  );
}
