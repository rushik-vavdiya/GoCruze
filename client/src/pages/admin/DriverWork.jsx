import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { TrendingUp, UserRound } from "lucide-react";
import * as workApi from "../../api/work.api.js";
import { Initials } from "../../components/admin/Detail.jsx";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import { MonthPick, Stars } from "../../components/work/Report.jsx";
import { PayModal } from "../../components/work/SalaryPanels.jsx";
import { hoursText, kmText, payText, thisMonth, timeText } from "../../components/work/words.js";
import Button from "../../components/ui/Button.jsx";
import EmptyState, { ErrorState } from "../../components/ui/EmptyState.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { useLive } from "../../live/live.js";
import { formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

const Fact = ({ label, children }) => <div><dt className="text-xs text-stone-600">{label}</dt><dd className="font-bold text-stone-900 tabular-nums">{children}</dd></div>;

// Admin: what every driver did in one month, who is at work now, and the salary that is still to pay
export default function DriverWork() {
  const [month, setMonth] = useState(thisMonth);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [raising, setRaising] = useState(null); // driver whose pay is changed in the box
  const load = useCallback(() => workApi.getAllWork(month).then((d) => { setData(d); setError(""); }).catch((err) => setError(getErrorMessage(err))), [month]);
  useEffect(() => { load(); }, [load]);
  useLive(["work", "bookings", "drivers"], load);

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader title="Work and salary" description="Attendance, kilometres and salary of your drivers. Press a driver to see every day."><MonthPick month={month} onChange={setMonth} /></PageHeader>
      {error ? <ErrorState title="Could not load the work" text={error} onRetry={load} /> : data?.month !== month ? <Skeleton className="h-96 w-full rounded-3xl" /> : data.items.length === 0 ? (
        <EmptyState icon={UserRound} title="No approved drivers" text="Approve a driver first. Then the work will show here." />
      ) : (
        <ul className="space-y-3" aria-label="Drivers">
          {data.items.map(({ driver, shift, summary: s, balancePaise, rating }) => (
            <li key={driver._id} className="relative grid items-center gap-x-6 gap-y-4 rounded-3xl bg-white p-4 transition-colors hover:bg-amber-50 sm:p-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)_auto]">
              <div className="flex min-w-0 items-center gap-4">
                <Initials name={driver.name} />
                <div className="min-w-0">
                  <h2 className="text-lg leading-tight text-stone-900"><Link to={`/admin/driver-work/${driver._id}?month=${month}`} className="after:absolute after:inset-0 after:rounded-3xl hover:underline">{driver.name}</Link></h2>
                  <Stars value={rating.average} count={rating.count} />
                  <div className="mt-1">{shift ? <StatusBadge status={shift.onBreak ? "pending" : "active"} label={`${shift.onBreak ? "On a break" : "Driving"}: ${shift.car}, since ${timeText(shift.startAt)}`} /> : <StatusBadge status="hidden" label="Not at work now" />}</div>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3 lg:grid-cols-6">
                <Fact label="Days present">{s.presentDays}{s.missedDays > 0 && <span className="font-normal text-red-700"> ({s.missedDays} missed)</span>}</Fact>
                <Fact label="Drives">{s.drives}</Fact>
                <Fact label="Driven">{kmText(s.km)}</Fact>
                <Fact label="Time at work">{hoursText(s.minutes)}</Fact>
                <Fact label="Salary">{formatRupees(s.payPaise)}<span className="block text-xs font-normal text-stone-600">{payText(driver)}</span></Fact>
                <Fact label={balancePaise < 0 ? "Paid in advance" : "Still to pay"}><span className={balancePaise > 0 ? "text-red-700" : ""}>{formatRupees(Math.abs(balancePaise))}</span></Fact>
              </dl>
              <Button variant="secondary" size="sm" className="relative z-10 max-xl:w-full" aria-label={`Change the pay of ${driver.name}`} onClick={() => setRaising(driver)}><TrendingUp className="size-4" aria-hidden="true" /> Change pay</Button>
            </li>
          ))}
        </ul>
      )}
      {raising && <PayModal driver={raising} onClose={() => setRaising(null)} onChange={load} />}
    </div>
  );
}
