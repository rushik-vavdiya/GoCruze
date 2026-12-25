import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FileSignature, Search, SlidersHorizontal } from "lucide-react";
import * as agreementApi from "../../api/agreement.api.js";
import { AGREEMENT } from "../../components/agreement/words.js";
import { showDate } from "../../components/admin/Detail.jsx";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import Button from "../../components/ui/Button.jsx";
import EmptyState, { ErrorState } from "../../components/ui/EmptyState.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import { useLive } from "../../live/live.js";

const TABS = [["", "All"], ["pending", "To prepare"], ["issued", "Waiting for customer"], ["signed", "Signed"]];
const utc = { timeZone: "UTC" };

// Every car booking and where its rental agreement stands
export default function AgreementList() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "", kind = params.get("kind") || "", search = params.get("search") || "", page = Number(params.get("page")) || 1;
  const [data, setData] = useState(null), [error, setError] = useState(""), [stats, setStats] = useState(null), [text, setText] = useState(search);

  const set = (next) => setParams(Object.fromEntries(Object.entries({ status, kind, search, ...next }).filter(([, v]) => v)), { replace: true });
  const load = useCallback(() => {
    setError("");
    agreementApi.getAgreements({ status, kind, search, page, limit: 12 }).then(setData).catch((err) => setError(getErrorMessage(err)));
    agreementApi.getAgreementStats().then(setStats).catch(() => {});
  }, [status, kind, search, page]);
  useEffect(() => { load(); }, [load]);
  useLive(["bookings"], load);
  useEffect(() => {
    if (text === search) return;
    const id = setTimeout(() => set({ search: text }), 350);
    return () => clearTimeout(id);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <PageHeader title="Rental agreements" description="Review the rules, sign for the company, print and collect the customer's signature.">
        <Button to="/admin/agreements/rules" variant="secondary" size="lg"><SlidersHorizontal className="size-5" aria-hidden="true" /> Edit rules</Button>
      </PageHeader>

      <dl className="grid grid-cols-3 gap-2 sm:gap-3">
        {[["To prepare", stats?.pending], ["Waiting for customer", stats?.issued], ["Signed", stats?.signed]].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end rounded-2xl bg-white p-3 sm:p-5"><dt className="text-xs text-stone-600 sm:text-sm">{label}</dt><dd className="font-display text-3xl leading-tight text-stone-900 tabular-nums">{value ?? "–"}</dd></div>
        ))}
      </dl>

      <Tabs label="State of the agreement" value={status} onChange={(v) => set({ status: v })} tabs={TABS.map(([value, label]) => ({ value, label }))} />
      <div className="grid gap-2.5 sm:grid-cols-[1fr_220px]">
        <label className="relative block"><span className="sr-only">Search</span><Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-stone-600" aria-hidden="true" /><input type="search" className="field !pl-11" placeholder="Customer, phone, car or number plate" value={text} onChange={(e) => setText(e.target.value)} /></label>
        <select className="field" aria-label="Rental type" value={kind} onChange={(e) => set({ kind: e.target.value })}><option value="">All rental types</option><option value="self">Self drive</option><option value="driver">With a driver</option></select>
      </div>

      {error ? <ErrorState title="Could not load the agreements" text={error} onRetry={load} />
        : !data ? <Skeleton className="h-72 w-full rounded-3xl" />
        : data.items.length === 0 ? <EmptyState icon={FileSignature} title="Nothing here" text="No booking matches these choices." />
        : (
          <>
            <ul className="grid gap-3 lg:grid-cols-2">
              {data.items.map((a) => (
                <li key={a.bookingId}>
                  <Link to={`/admin/agreements/${a.bookingId}`} className="flex h-full flex-col gap-2 rounded-3xl bg-white p-4 transition-colors hover:bg-amber-50 sm:p-5">
                    <span className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm text-stone-600">{a.number}</b><StatusBadge status={AGREEMENT[a.status][0]} label={AGREEMENT[a.status][1]} /></span>
                    <span className="font-display text-xl leading-tight text-stone-900">{a.customer}</span>
                    <span className="text-sm text-stone-900">{a.car}</span>
                    <span className="text-xs text-stone-600">{showDate(a.startDate, utc)} to {showDate(a.endDate, utc)} · {a.kind === "driver" ? "With a driver" : "Self drive"}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={data.page} pages={data.pages} total={data.total} limit={data.limit} onChange={(p) => set({ page: String(p) })} />
          </>
        )}
    </div>
  );
}
