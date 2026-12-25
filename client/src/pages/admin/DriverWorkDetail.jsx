import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import * as workApi from "../../api/work.api.js";
import { BackLink, DetailHeader } from "../../components/admin/Detail.jsx";
import { Attendance, DayList, MonthCards, MonthPick, Ratings, Stars } from "../../components/work/Report.jsx";
import { FixShift, PayPanel, SalaryPanel } from "../../components/work/SalaryPanels.jsx";
import { payText, thisMonth } from "../../components/work/words.js";
import Button from "../../components/ui/Button.jsx";
import { ErrorState } from "../../components/ui/EmptyState.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { useLive } from "../../live/live.js";
import { getErrorMessage } from "../../utils/errors.js";

// Admin: everything one driver did in a month, the pay and the salary payments
export default function DriverWorkDetail() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const month = params.get("month") || thisMonth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [fixing, setFixing] = useState(null);
  const load = useCallback(() => workApi.getDriverReport(id, month).then((d) => { setData(d); setError(""); }).catch((err) => setError(getErrorMessage(err))), [id, month]);
  useEffect(() => { load(); }, [load]);
  useLive(["work", "bookings"], load);

  const back = <BackLink to="/admin/driver-work">All drivers</BackLink>;
  if (error) return <div className="space-y-4">{back}<ErrorState title="Could not load this driver" text={error} onRetry={load} /></div>;
  if (!data) return <div className="space-y-4">{back}<Skeleton className="h-24 w-full rounded-3xl" /><Skeleton className="h-96 w-full rounded-3xl" /></div>;
  const { driver } = data;
  return (
    <div className="space-y-3">
      {back}
      <DetailHeader title={driver.name} text={`Pay: ${payText(driver)}`}>
        <div className="flex flex-wrap items-center gap-4"><Stars dark value={data.rating.average} count={data.rating.count} /><Link to={`/admin/drivers/${id}`} className="inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4">Licence and details</Link></div>
      </DetailHeader>
      <MonthPick month={month} onChange={(m) => setParams(m === thisMonth() ? {} : { month: m }, { replace: true })} />
      <MonthCards summary={data.summary} />
      <div className="grid grid-cols-1 items-start gap-4 pt-1 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-4">
          <DayList days={data.days} shiftAction={(s) => <Button size="sm" variant="secondary" onClick={() => setFixing(s)}>{s.open ? "Clock out" : "Change"}</Button>} />
          <Ratings rating={data.rating} />
        </div>
        <aside className="min-w-0 space-y-4">
          <Attendance month={month} days={data.days} summary={data.summary} />
          <SalaryPanel report={data} onChange={load} />
          <PayPanel key={id} driver={driver} onChange={load} />
        </aside>
      </div>
      {fixing && <FixShift shift={fixing} onClose={() => setFixing(null)} onChange={load} />}
    </div>
  );
}
