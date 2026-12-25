import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CarFront, Eye, Gem, Plane, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as weddingApi from "../../api/wedding.api.js";
import { showDate } from "../../components/admin/Detail.jsx";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatCards from "../../components/admin/StatCards.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import Button from "../../components/ui/Button.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Filter from "../../components/ui/Filter.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import useListParams from "../../hooks/useListParams.js";
import { formatDate, formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";
import { useLive } from "../../live/live.js";

const rupees = (n) => formatRupees(n * 100);

// Admin: booking requests from the Helicopter and Wedding convoy pages.
export default function WeddingList() {
  const list = useListParams(), navigate = useNavigate();
  const [result, setResult] = useState(null), [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true), [error, setError] = useState("");
  const queryKey = list.params.toString();
  const status = list.get("status"), kind = list.get("kind"), when = list.get("when");

  const load = useCallback((quiet) => {
    if (quiet !== true) setLoading(true); // live updates change the rows without the grey bars
    setError("");
    weddingApi.getWeddings(list.query).then(setResult).catch((err) => setError(getErrorMessage(err))).finally(() => setLoading(false));
    weddingApi.getWeddingStats().then(setStats).catch(() => {});
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  useLive(["weddings"], () => load(true));

  const open = (b) => navigate(`/admin/weddings/${b._id}`);
  async function remove(b) {
    if (!window.confirm(`Delete the booking of ${b.name}? This cannot be undone.`)) return;
    try {
      await weddingApi.deleteWedding(b._id);
      toast.success("Booking deleted");
      if (result.items.length === 1 && list.page > 1) list.setPage(list.page - 1);
      else load();
    } catch (err) { toast.error(getErrorMessage(err)); }
  }

  const columns = [
    { key: "name", label: "Customer", sortable: true, className: "min-w-[140px]", render: (b) => <div><p className="font-bold text-stone-900">{b.name}</p><p className="text-xs text-stone-600">{b.phone}</p></div> },
    { key: "package", label: "Booking", className: "min-w-[170px]", render: (b) => {
      const Icon = b.kind === "helicopter" ? Plane : CarFront;
      return <div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-stone-100 max-sm:hidden"><Icon className="size-5" aria-hidden="true" /></span><div><p>{b.package}</p><p className="text-xs text-stone-600">{b.kind === "helicopter" ? "Helicopter" : "Convoy"}</p></div></div>;
    } },
    { key: "date", label: "Wedding date", sortable: true, className: "whitespace-nowrap", render: (b) => <div><p>{showDate(b.date, { timeZone: "UTC" })}</p><p className="text-xs text-stone-600">{b.city}</p></div> },
    { key: "price", label: "Price", className: "whitespace-nowrap", render: (b) => b.finalPrice === null
      ? <span className="text-stone-600">Not set</span>
      : <div><p className="font-bold tabular-nums">{rupees(b.finalPrice)}</p>{b.status !== "cancelled" && <p className="text-xs text-stone-600">{b.paid >= b.finalPrice ? "All paid" : `${rupees(b.finalPrice - b.paid)} left`}</p>}</div> },
    { key: "createdAt", label: "Asked on", sortable: true, className: "whitespace-nowrap", render: (b) => formatDate(b.createdAt) },
    { key: "status", label: "Status", render: (b) => <StatusBadge status={b.status} /> },
  ];
  const show = (changes) => list.update({ status: "", kind: "", when: "", search: "", ...changes });

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader title="Wedding bookings" description="Requests from the helicopter and convoy pages. Agree a price, then confirm.">
        <Button variant="secondary" to="/admin/services">Packages and prices</Button>
      </PageHeader>

      {stats && <StatCards cards={[
        { label: "Waiting for you", value: stats.pending, hot: stats.pending > 0, onClick: () => show({ status: "pending" }) },
        { label: "Confirmed weddings coming", value: stats.coming, onClick: () => show({ status: "confirmed", when: "coming", sort: "date" }) },
        { label: "Booked in total", value: rupees(stats.revenue) },
        { label: "Left to pay", value: rupees(stats.leftToPay) },
      ]} />}

      <Tabs label="Kind of booking" value={kind} onChange={(v) => list.setFilter("kind", v)} tabs={[{ value: "", label: "All" }, { value: "helicopter", label: "Helicopter" }, { value: "convoy", label: "Convoy" }]} />

      <div className="flex flex-wrap gap-2.5">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Name, phone, city or package" label="Search" className="min-w-[min(100%,17rem)] flex-1" />
        <Filter label="Filter by status" value={status} onChange={(v) => list.setFilter("status", v)} className="max-sm:flex-1" options={[["", "Any status"], ["pending", "Waiting"], ["confirmed", "Confirmed"], ["completed", "Completed"], ["cancelled", "Cancelled"]]} />
        <Filter label="Filter by date" value={when} onChange={(v) => list.setFilter("when", v)} className="max-sm:flex-1" options={[["", "Any date"], ["coming", "Coming up"], ["past", "Past"]]} />
      </div>

      <DataTable
        label="Wedding bookings" columns={columns} rows={result?.items || []} loading={loading} error={error} onRetry={load}
        sort={list.sort} onSort={list.setSort} emptyIcon={Gem} emptyTitle="No wedding bookings found" emptyText="Requests from the helicopter and convoy pages appear here."
        onRowClick={open}
        actions={(b) => [
          { label: "Open", icon: Eye, main: true, onClick: () => open(b) },
          { label: "Delete", icon: Trash2, danger: true, onClick: () => remove(b) },
        ]}
      />
      {result && !error && result.total > 0 && <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />}
    </div>
  );
}
