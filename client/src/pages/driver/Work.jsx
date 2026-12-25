import { useCallback, useState } from "react";
import * as workApi from "../../api/work.api.js";
import { MoneyLine, Panel, showDate } from "../../components/admin/Detail.jsx";
import PageHeader from "../../components/admin/PageHeader.jsx";
import { Attendance, DayList, MonthCards, MonthPick } from "../../components/work/Report.jsx";
import { payText, thisMonth } from "../../components/work/words.js";
import { ErrorState } from "../../components/ui/EmptyState.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { formatRupees } from "../../utils/format.js";
import useDriverData from "./useDriverData.js";

// Attendance, kilometres and salary of the driver, month by month
export default function Work() {
  const [month, setMonth] = useState(thisMonth);
  const { data, error, load } = useDriverData(useCallback(() => workApi.getMyReport(month), [month]));
  return (
    <div className="space-y-4">
      <PageHeader title="My salary" description={data ? `Your pay is ${payText(data.driver)}.` : undefined}><MonthPick month={month} onChange={setMonth} /></PageHeader>
      {error ? <ErrorState title="Could not load your work" text={error} onRetry={load} /> : data?.month !== month ? <Skeleton className="h-96 w-full rounded-3xl" /> : (
        <>
          <MonthCards summary={data.summary} />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Attendance month={month} days={data.days} summary={data.summary} />
            <Panel title="Salary, all months">
              <dl>
                <MoneyLine label="Earned">{formatRupees(data.salary.earnedPaise)}</MoneyLine>
                {data.salary.fuelPaise > 0 && <MoneyLine label="Fuel you paid">{formatRupees(data.salary.fuelPaise)}</MoneyLine>}
                <MoneyLine label="Paid to you">{formatRupees(data.salary.paidPaise)}</MoneyLine>
                <MoneyLine strong label={data.salary.balancePaise < 0 ? "Paid in advance" : "Still to get"}>{formatRupees(Math.abs(data.salary.balancePaise))}</MoneyLine>
              </dl>
              {data.payments.length > 0 && (
                <ul className="mt-3 divide-y divide-stone-200 rounded-2xl bg-stone-100 px-4 text-sm">
                  {data.payments.map((p) => <li key={p._id} className="py-2.5"><b className="text-stone-900">{formatRupees(p.amountPaise)} {p.method === "cash" ? "in cash" : "online"}</b><span className="block text-xs text-stone-600">{[showDate(p.paidAt), p.note].filter(Boolean).join(", ")}</span></li>)}
                </ul>
              )}
            </Panel>
          </div>
          <DayList days={data.days} />
        </>
      )}
    </div>
  );
}
