import { useCallback, useEffect, useState } from "react";
import { Check, Eye, ExternalLink, UserRound, X } from "lucide-react";
import toast from "react-hot-toast";
import * as adminApi from "../../api/admin.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Button from "../../components/ui/Button.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { getErrorMessage } from "../../utils/errors.js";

const tabs = [
  { value: "", label: "All" },
  { value: "pending", label: "Waiting" },
  { value: "verified", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const statuses = ["active", "unavailable", "retired"];

const control =
  "h-11 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-800 outline-none transition hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10";

function showDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function DetailRow({ label, children }) {
  return (
    <div className="flex justify-between gap-4 border-b border-stone-100 py-2.5 text-sm">
      <span className="text-stone-500">{label}</span>
      <span className="text-right font-medium text-stone-900">{children}</span>
    </div>
  );
}

// Admin list of drivers with verification tabs, search, sorting and pages.
export default function DriverList() {
  const list = useListParams();
  const verification = list.get("verification");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const queryKey = list.params.toString();

  const loadDrivers = useCallback(() => {
    setLoading(true);
    setError("");
    const params = { page: list.page, limit: list.limit };
    if (verification) params.verification = verification;
    if (list.get("search")) params.search = list.get("search");
    if (list.sort) params.sort = list.sort;

    adminApi
      .getDrivers(params)
      .then(setResult)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadDrivers();
  }, [loadDrivers]);

  async function openDetails(driver) {
    try {
      const response = await adminApi.getDriver(driver._id);
      setViewing(response.driver);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleApprove(driver) {
    if (!window.confirm(`Approve ${driver.name} as a driver?`)) return;
    try {
      await adminApi.approveDriver(driver._id);
      toast.success("Driver approved");
      setViewing(null);
      loadDrivers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleReject(event) {
    event.preventDefault();
    if (reason.trim().length < 3) {
      toast.error("Please write a reason");
      return;
    }
    setSaving(true);
    try {
      await adminApi.rejectDriver(rejecting._id, reason.trim());
      toast.success("Driver rejected");
      setRejecting(null);
      setViewing(null);
      loadDrivers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleStatus(driver, status) {
    if (status === driver.status) return;
    try {
      await adminApi.changeDriverStatus(driver._id, status);
      toast.success("Driver status changed");
      loadDrivers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const columns = [
    {
      key: "name",
      label: "Driver",
      sortable: true,
      render: (driver) => (
        <div>
          <p className="font-medium text-stone-900">{driver.name}</p>
          <p className="text-xs text-stone-500">{driver.phone}</p>
        </div>
      ),
    },
    {
      key: "licenceNumber",
      label: "Licence",
      render: (driver) => (
        <div>
          <p className="font-mono text-stone-800">{driver.licenceNumber}</p>
          <p className="text-xs text-stone-500">Expires {showDate(driver.licenceExpiry)}</p>
        </div>
      ),
    },
    { key: "location", label: "Location", render: (driver) => driver.locationId?.name || "—" },
    { key: "experienceYears", label: "Experience", sortable: true, render: (driver) => `${driver.experienceYears} years` },
    {
      key: "verification",
      label: "Verification",
      sortable: true,
      render: (driver) => (
        <div>
          <StatusBadge status={driver.verification} />
          {driver.verification === "rejected" && driver.rejectReason && (
            <p className="mt-1 max-w-[180px] text-xs text-stone-500">{driver.rejectReason}</p>
          )}
        </div>
      ),
    },
    {
      key: "status",
      label: "Availability",
      sortable: true,
      render: (driver) => (
        <select
          value={driver.status}
          onChange={(e) => handleStatus(driver, e.target.value)}
          className={`${control} capitalize`}
          aria-label={`Change availability of ${driver.name}`}
        >
          {statuses.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Drivers" description="Review driver applications and manage driver availability." />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs label="Driver verification" tabs={tabs} value={verification} onChange={(value) => list.setFilter("verification", value)} />
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by name, phone or licence" label="Search drivers" className="lg:w-80" />
      </div>

      <DataTable
        label="Drivers"
        columns={columns}
        rows={result?.items || []}
        loading={loading}
        error={error}
        onRetry={loadDrivers}
        sort={list.sort}
        onSort={list.setSort}
        emptyIcon={UserRound}
        emptyTitle="No drivers found"
        emptyText={list.get("search") || verification ? "Try a different search or filter." : "Driver applications will appear here."}
        actions={(driver) => [
          { label: "View details", icon: Eye, onClick: () => openDetails(driver) },
          { label: "Approve", icon: Check, hidden: driver.verification === "verified", onClick: () => handleApprove(driver) },
          { label: "Reject", icon: X, danger: true, hidden: driver.verification === "rejected", onClick: () => { setRejecting(driver); setReason(""); } },
        ]}
      />

      {result && !error && result.total > 0 && (
        <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />
      )}

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} labelledBy="driver-title" width="max-w-[520px]">
        {viewing && (
          <>
            <h2 id="driver-title" className="text-lg font-semibold text-stone-900">{viewing.name}</h2>
            <div className="mt-4">
              <DetailRow label="Verification"><StatusBadge status={viewing.verification} /></DetailRow>
              <DetailRow label="Availability"><StatusBadge status={viewing.status} /></DetailRow>
              <DetailRow label="Email">{viewing.userId?.email || "—"}</DetailRow>
              <DetailRow label="Phone">{viewing.phone}</DetailRow>
              <DetailRow label="Licence number">{viewing.licenceNumber}</DetailRow>
              <DetailRow label="Licence expiry">{showDate(viewing.licenceExpiry)}</DetailRow>
              <DetailRow label="Location">{viewing.locationId?.name || "—"}</DetailRow>
              <DetailRow label="Experience">{viewing.experienceYears} years</DetailRow>
              {viewing.rejectReason && <DetailRow label="Reject reason">{viewing.rejectReason}</DetailRow>}
            </div>
            {viewing.documentIds?.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-sm font-medium text-stone-900">Documents</p>
                <ul className="space-y-2">
                  {viewing.documentIds.map((document) => (
                    <li key={document._id} className="flex items-center justify-between gap-3 rounded-md border border-stone-200 px-3 py-2 text-sm">
                      <a href={document.file?.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 capitalize text-stone-800 hover:underline">
                        {document.kind} <ExternalLink className="size-3.5" />
                      </a>
                      <StatusBadge status={document.reviewStatus} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-6 flex justify-end gap-2">
              {viewing.verification !== "rejected" && (
                <Button variant="secondary" onClick={() => { setRejecting(viewing); setReason(""); }}>Reject</Button>
              )}
              {viewing.verification !== "verified" && <Button onClick={() => handleApprove(viewing)}>Approve</Button>}
            </div>
          </>
        )}
      </Modal>

      <Modal open={Boolean(rejecting)} onClose={() => setRejecting(null)} labelledBy="reject-driver-title">
        <h2 id="reject-driver-title" className="text-lg font-semibold text-stone-900">Reject driver</h2>
        <p className="mt-1 text-sm text-stone-500">{rejecting && `${rejecting.name} will see this reason.`}</p>
        <form onSubmit={handleReject} className="mt-5 space-y-4">
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="The licence photo is not clear."
            aria-label="Reason"
            className="block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button type="submit" variant="danger" loading={saving}>Reject</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
