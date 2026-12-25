import { useCallback, useEffect, useState } from "react";
import { Check, Eye, UserRound, X } from "lucide-react";
import { useNavigate, useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import * as adminApi from "../../api/admin.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import { Initials } from "../../components/admin/Detail.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { getErrorMessage } from "../../utils/errors.js";
import { useLive } from "../../live/live.js";

const tabs = [
  { value: "", label: "All" },
  { value: "pending", label: "Waiting" },
  { value: "verified", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const statuses = ["active", "unavailable", "retired"];
const statusWords = { active: "Available", unavailable: "Not available", retired: "Retired" };

function showDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

// Admin list of drivers with verification tabs, search, sorting and pages.
export default function DriverList() {
  const list = useListParams();
  const { badges } = useOutletContext();
  const verification = list.get("verification");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const queryKey = list.params.toString();

  const loadDrivers = useCallback((quiet) => {
    if (quiet !== true) setLoading(true);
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
  useLive(["drivers"], () => loadDrivers(true));

  async function handleApprove(driver) {
    if (!window.confirm(`Approve ${driver.name} as a driver?`)) return;
    try {
      await adminApi.approveDriver(driver._id);
      toast.success("Driver approved");
      loadDrivers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleStatus(driver, status) {
    if (status === driver.status) return;
    try {
      await adminApi.changeDriverStatus(driver._id, status);
      toast.success("Driver updated");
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
      className: "min-w-[220px]",
      render: (driver) => (
        <div className="flex items-center gap-4">
          <Initials name={driver.name} />
          <div className="min-w-0">
            <p className="font-bold text-stone-900">{driver.name}</p>
            <p className="text-xs text-stone-600">{driver.phone}</p>
          </div>
        </div>
      ),
    },
    {
      key: "licenceNumber",
      label: "Licence",
      className: "whitespace-nowrap",
      render: (driver) => {
        const old = driver.licenceExpiry && new Date(driver.licenceExpiry) < new Date();
        return <div><p>{driver.licenceNumber}</p><p className={`text-xs ${old ? "font-bold text-red-700" : "text-stone-600"}`}>{old ? "Ended" : "Valid until"} {showDate(driver.licenceExpiry)}</p></div>;
      },
    },
    { key: "location", label: "Works from", render: (driver) => driver.locationId?.name || "Not chosen" },
    { key: "experienceYears", label: "Experience", sortable: true, className: "whitespace-nowrap", render: (driver) => `${driver.experienceYears} ${driver.experienceYears === 1 ? "year" : "years"}` },
    {
      key: "verification",
      label: "Status",
      sortable: true,
      render: (driver) => (
        <div>
          {/* An approved driver is available or not. Before that, only the decision matters. */}
          {driver.verification === "verified" ? <StatusBadge status={driver.status} label={statusWords[driver.status]} /> : <StatusBadge status={driver.verification} />}
          {driver.verification === "rejected" && driver.rejectReason && <p className="mt-1 max-w-[200px] text-xs text-stone-600">{driver.rejectReason}</p>}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader title="Drivers" description="Check new drivers here. Press a driver to see the licence and documents." />

      <Tabs label="Driver status" tabs={tabs.map((t) => (t.value === "pending" ? { ...t, waits: badges.drivers } : t))} value={verification} onChange={(value) => list.setFilter("verification", value)} />
      <SearchInput value={list.search} onChange={list.setSearch} placeholder="Name, phone or licence number" label="Search drivers" />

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
        onRowClick={(driver) => navigate(`/admin/drivers/${driver._id}`)}
        actions={(driver) => [
          { label: driver.verification === "pending" ? "Check" : "Open", icon: Eye, main: true, to: `/admin/drivers/${driver._id}` },
          ...(driver.verification === "verified" ? statuses : []).filter((x) => x !== driver.status).map((x) => ({ label: `Set to ${statusWords[x].toLowerCase()}`, icon: UserRound, onClick: () => handleStatus(driver, x) })),
          { label: "Approve", icon: Check, hidden: driver.verification === "verified", onClick: () => handleApprove(driver) },
          { label: "Reject", icon: X, danger: true, hidden: driver.verification === "rejected", onClick: () => navigate(`/admin/drivers/${driver._id}/reject`) },
        ]}
      />

      {result && !error && result.total > 0 && (
        <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />
      )}
    </div>
  );
}
