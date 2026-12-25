// The month of one driver. Used in the driver panel and on the admin page of the driver.
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { Panel } from "../admin/Detail.jsx";
import StatCards from "../admin/StatCards.jsx";
import StatusBadge from "../admin/StatusBadge.jsx";
import { formatRupees } from "../../utils/format.js";
import { dayText, hoursText, kmText, monthText, moveMonth, payText, thisMonth, timeText } from "./words.js";

export function MonthPick({ month, onChange }) {
  const arrow = "grid size-11 place-items-center rounded-lg text-stone-900 transition-colors hover:bg-stone-100 disabled:opacity-30";
  return (
    <div className="flex w-full items-center justify-between rounded-xl bg-white p-1 sm:w-fit" role="group" aria-label="Month">
      <button type="button" className={arrow} aria-label="Month before" onClick={() => onChange(moveMonth(month, -1))}><ChevronLeft className="size-5" aria-hidden="true" /></button>
      <span className="min-w-40 pt-0.5 text-center font-bold text-stone-900" aria-live="polite">{monthText(month)}</span>
      <button type="button" className={arrow} aria-label="Next month" disabled={month >= thisMonth()} onClick={() => onChange(moveMonth(month, 1))}><ChevronRight className="size-5" aria-hidden="true" /></button>
    </div>
  );
}

export const Stars = ({ value, count, dark }) => (
  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-stone-900">
    <Star className={`size-4 ${dark ? `text-stone-900 ${value ? "fill-stone-900" : ""}` : value ? "fill-amber-400 text-amber-500" : "text-stone-400"}`} aria-hidden="true" />
    {value ? <span>{value} of 5{count !== undefined && <span className="font-normal text-stone-600"> ({count} {count === 1 ? "rating" : "ratings"})</span>}</span> : <span className="font-normal text-stone-600">No rating yet</span>}
  </span>
);

export function MonthCards({ summary: s }) {
  return (
    <StatCards cards={[
      { label: "Days present", value: s.presentDays },
      { label: s.drives === 1 ? "Drive" : "Drives", value: s.drives },
      { label: "Driven", value: kmText(s.km) },
      { label: "Salary this month", value: formatRupees(s.payPaise), hot: true },
    ]} />
  );
}

const cell = { present: "bg-emerald-700 font-bold text-white", missed: "bg-red-100 font-bold text-red-800", none: "bg-stone-100 text-stone-600" };

// The month as a calendar: green = at work, red = had a job but did not clock in
export function Attendance({ month, days, summary }) {
  const first = new Date(`${month}-01T00:00:00Z`), before = (first.getUTCDay() + 6) % 7; // weeks start on Monday
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const known = Object.fromEntries(days.map((d) => [d.date, d.present ? "present" : "missed"]));
  return (
    <Panel title="Attendance" description={`${summary.presentDays} present, ${summary.missedDays} missed`}>
      <div className="grid grid-cols-7 gap-1.5 text-center text-sm">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <span key={d} aria-hidden="true" className="text-xs text-stone-600">{d}</span>)}
        {Array.from({ length: before }, (_, i) => <span key={`x${i}`} />)}
        {Array.from({ length: count }, (_, i) => {
          const state = known[`${month}-${String(i + 1).padStart(2, "0")}`] || "none";
          return <span key={i} className={`grid h-10 place-items-center rounded-lg pt-0.5 ${cell[state]}`}>{i + 1}{state !== "none" && <span className="sr-only"> {state}</span>}</span>;
        })}
      </div>
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-stone-600">
        <span className="flex items-center gap-2"><i className="size-3 rounded bg-emerald-700" aria-hidden="true" /> Present</span>
        <span className="flex items-center gap-2"><i className="size-3 rounded border border-red-800 bg-red-100" aria-hidden="true" /> Had a job, did not clock in</span>
      </p>
    </Panel>
  );
}

// Every day with its clock times. shiftAction(shift) can put a button behind a line.
export function DayList({ days, shiftAction }) {
  return (
    <Panel title="Day by day">
      {days.length === 0 ? <p className="text-sm text-stone-600">Nothing in this month.</p> : (
        <ul className="divide-y divide-stone-200">
          {days.map((d) => (
            <li key={d.date} className="py-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p className="text-base font-bold text-stone-900">{dayText(d.date)}</p>
                {d.present ? <p className="font-bold text-stone-900 tabular-nums">{formatRupees(d.payPaise)}</p> : <StatusBadge status="rejected" label="Did not clock in" />}
              </div>
              {d.present && <p className="text-sm text-stone-600">{kmText(d.km)}, {hoursText(d.minutes)} at work{d.breakMinutes > 0 && `, ${hoursText(d.breakMinutes)} break`}</p>}
              {d.shifts.map((s) => (
                <div key={s._id} className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-stone-100 px-3.5 py-2.5 text-sm">
                  <p className="min-w-0 text-stone-900">
                    <b>{s.car}</b>, {timeText(s.startAt)} to {s.open ? "now" : timeText(s.endAt)}
                    <span className="block text-xs text-stone-600">Meter {s.startKm}{s.endKm !== null && ` to ${s.endKm}`} km, {payText(s)}{s.fixedByAdmin && ", changed by the office"}</span>
                  </p>
                  {shiftAction?.(s)}
                </div>
              ))}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function Ratings({ rating }) {
  return (
    <Panel title="Rating from customers" aside={<Stars value={rating.average} count={rating.count} />}>
      {rating.recent.length === 0 ? <p className="text-sm text-stone-600">Customers can give stars after a trip. They will show here.</p> : (
        <ul className="divide-y divide-stone-200">
          {rating.recent.map((r) => (
            <li key={r._id} className="py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-stone-900">{r.car}</b><Stars value={r.stars} /></div>
              {r.comment && <p className="mt-1 break-words text-stone-900">{r.comment}</p>}
              <p className="mt-0.5 text-xs text-stone-600">{dayText(r.at, { year: "numeric", weekday: undefined })}</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
