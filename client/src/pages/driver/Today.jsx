import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Camera, Check, Coffee, Flag, Phone, Play } from "lucide-react";
import toast from "react-hot-toast";
import * as workApi from "../../api/work.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import { Panel } from "../../components/admin/Detail.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import JobTools from "../../components/work/JobTools.jsx";
import JobCard from "../../components/work/JobCard.jsx";
import BringJob from "../../components/work/BringJob.jsx";
import MeterForm from "../../components/work/MeterForm.jsx";
import CarBack from "../../components/work/CarBack.jsx";
import { dayText, hoursText, kmText, payText, timeText, whenText } from "../../components/work/words.js";
import Button from "../../components/ui/Button.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { ErrorState } from "../../components/ui/EmptyState.jsx";
import { formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";
import { CONTACT } from "../../config/app.js";
import useDriverData from "./useDriverData.js";

const two = (n) => String(n).padStart(2, "0");
const clockFace = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };

// Where the driver is in the day: clock in, drive, clock out
function Steps({ at }) {
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Steps of the day">
      {["Clock in", "Drive", "Clock out"].map((name, i) => (
        <li key={name} aria-current={i === at ? "step" : undefined} className={`flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-1 pt-0.5 text-sm font-bold ${i === at ? "bg-stone-900 text-white" : i < at ? "bg-emerald-100 text-emerald-900" : "bg-white text-stone-600"}`}>
          {i < at ? <Check className="size-4" aria-label="Done" /> : <span>{i + 1}.</span>} {name}
        </li>
      ))}
    </ol>
  );
}

const ANSWER = { yes: ["verified", "Agrees"], no: ["rejected", "Says no"], wait: ["pending", "No answer yet"] };

// The driver said "finished": who has agreed until now
function Agreement({ finish }) {
  return (
    <div className="mt-5 rounded-2xl bg-stone-100 p-4 text-stone-900">
      <p className="text-base font-bold">{finish.customer === "no" || finish.admin === "no" ? "Somebody says the trip is not finished" : "You sent: the trip is finished"}</p>
      <ul className="mt-1 divide-y divide-stone-200 text-sm">
        {[["Customer", finish.customer], ["Office", finish.admin]].map(([who, value]) => <li key={who} className="flex items-center justify-between py-2">{who}<StatusBadge status={ANSWER[value || "wait"][0]} label={ANSWER[value || "wait"][1]} /></li>)}
      </ul>
      {finish.note && <p className="mt-1 text-sm break-words text-red-800">Reason: {finish.note}</p>}
      <p className="mt-1 text-sm text-stone-600">{finish.customer === "no" || finish.admin === "no" ? "Call the office, or clock in again if you drive on." : "When both agree, you tell us how the car is and bring it back."}</p>
    </div>
  );
}

// Before the first clock in: my photo, the photo of the customer, then the OK of the office
function StartCheck({ job, onSend, onStart }) {
  const { km, customer, ok, note } = job.start, [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  if (ok) return (
    <div className="mt-5 rounded-2xl bg-emerald-100 p-4 text-stone-900">
      <p className="text-base font-bold">The office says OK. You can start.</p>
      <p className="mt-1 text-sm">The meter at the start: <b>{km} km</b>.</p>
      <Button size="lg" variant="accent" className="mt-3 w-full" loading={busy} onClick={async () => { setBusy(true); await onStart(); setBusy(false); }}><Play className="size-5" aria-hidden="true" /> Clock in and start</Button>
    </div>
  );
  if (km !== null) return (
    <div className="mt-5 rounded-2xl bg-stone-100 p-4 text-stone-900">
      <p className="text-base font-bold">Please wait for the OK of the office</p>
      <ul className="mt-1 divide-y divide-stone-200 text-sm">
        {[["Your photo", true, `Sent, ${km} km`], ["Photo of the customer", customer, customer ? "Sent" : "Not sent yet"], ["Office", false, customer ? "Checks it now" : "Waits for the customer"]].map(([who, done, text]) => <li key={who} className="flex items-center justify-between gap-3 py-2">{who}<StatusBadge status={done ? "verified" : "pending"} label={text} /></li>)}
      </ul>
      <p className="mt-1 text-sm text-stone-600">{customer ? "You get a message when you can start." : "Ask the customer to open My trips and add a photo of the meter."}</p>
    </div>
  );
  return (
    <>
      {note && <p role="status" className="mt-5 rounded-2xl bg-amber-200 p-4 text-sm font-bold break-words text-stone-900">Please send it again: {note}</p>}
      {open ? <MeterForm label="What does the car meter show? (km)" hint="Look at the number in front of the steering wheel. The office compares it with the customer." button="Send photo" icon={Check} onCancel={() => setOpen(false)} onSave={onSend} />
        : <><Button size="lg" variant="accent" className="mt-5 w-full" onClick={() => setOpen(true)}><Camera className="size-5" aria-hidden="true" /> Send start photo</Button><p className="mt-2 text-sm text-stone-600">When everybody is in the car, you and the customer both send a photo of the meter. When the office says OK, you can clock in.</p></>}
    </>
  );
}

// The running clock: driving or on a break
function Running({ shift, job, offset, act, onOut }) {
  const [now, setNow] = useState(Date.now());
  const [out, setOut] = useState(false);
  const [finished, setFinished] = useState(!!job?.lastDay); // on the last day the whole trip is most likely over
  const [busy, setBusy] = useState(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const time = now + offset, ms = (v) => new Date(v).getTime();
  const rest = shift.breaks.reduce((sum, b) => sum + Math.max(0, (b.endAt ? ms(b.endAt) : time) - ms(b.startAt)), 0);
  const pause = shift.breaks.find((b) => !b.endAt);
  async function press() {
    setBusy(true);
    await act(pause ? workApi.endBreak : workApi.startBreak, pause ? "Good drive! The clock runs again." : "Break started");
    setBusy(false);
  }
  return (
    <section className={`rounded-3xl p-5 text-stone-900 sm:p-7 ${pause ? "bg-sky-100" : "bg-amber-400"}`}>
      <h2 className="text-2xl">{pause ? "You are on a break" : "You are driving"}</h2>
      <p className="text-base">{shift.car}, since {timeText(shift.startAt)}</p>
      <p className="mt-3 font-display text-[clamp(3rem,15vw,5rem)] leading-none tabular-nums" role="timer">{clockFace(pause ? time - ms(pause.startAt) : time - ms(shift.startAt) - rest)}</p>
      <p className="mt-1 text-sm">{pause ? `break time. Work until now: ${hoursText(Math.floor((time - ms(shift.startAt) - rest) / 60000))}` : `work time${rest >= 60000 ? `, ${hoursText(Math.floor(rest / 60000))} break not counted` : ""}`}</p>
      <p className="mt-3 text-sm">Meter at the start: <b>{shift.startKm} km</b>. Pay: <b>{payText(shift)}</b>.</p>
      {out ? (
        <MeterForm label="What does the car meter show now? (km)" button="Clock out" icon={Flag} onSave={(km, photo) => onOut(km, !!job && finished, photo)} onCancel={() => setOut(false)}
          note={(km) => km !== "" && Number(km) >= shift.startKm && <p className="text-sm">You drove <b>{kmText(Math.round((Number(km) - shift.startKm) * 10) / 10)}</b>{shift.payType === "perKm" && <>. Salary: <b>{formatRupees(Math.round((Number(km) - shift.startKm) * shift.ratePaise))}</b></>}</p>}>
          {job && (
            <fieldset>
              <legend className="mb-1.5 text-sm font-bold">Is the whole trip finished?</legend>
              <div className="grid grid-cols-2 gap-2">
                {[[true, "Yes, finished"], [false, "No, I drive again"]].map(([value, text]) => (
                  <label key={text} className={`flex min-h-13 cursor-pointer items-center justify-center rounded-[10px] border-2 border-stone-900 px-2 pt-0.5 text-center text-sm font-bold has-focus-visible:outline-3 has-focus-visible:outline-blue-600 ${finished === value ? "bg-stone-900 text-white" : "bg-white"}`}>
                    <input type="radio" name="finished" className="sr-only" checked={finished === value} onChange={() => setFinished(value)} />{text}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </MeterForm>
      ) : (
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          <Button size="lg" loading={busy} onClick={press}>{pause ? <><Play className="size-5" aria-hidden="true" /> Drive again</> : <><Coffee className="size-5" aria-hidden="true" /> Car stopped, take a break</>}</Button>
          <Button size="lg" variant="secondary" onClick={() => setOut(true)}><Flag className="size-5" aria-hidden="true" /> Work is over, clock out</Button>
        </div>
      )}
    </section>
  );
}

// First page of the driver panel: the clock and the job of today
export default function Today() {
  const { data, setData, error, load } = useDriverData(workApi.getMyDay);
  const [chosen, setChosen] = useState(""); // job with the open clock in form

  const show = (day, text) => { setData(day); setChosen(""); toast.success(text); };
  async function act(request, text) {
    try { show(await request(), text); } catch (err) { toast.error(getErrorMessage(err)); load(); }
  }

  if (!data && error) return <ErrorState title="Could not load your day" text={error} onRetry={load} />;
  if (!data) return <div className="space-y-4"><Skeleton className="h-14 w-60" /><Skeleton className="h-72 w-full rounded-3xl" /></div>;

  const { shift, driver, todayShifts, jobs, money, brings = [] } = data;
  const bringNow = brings.filter((j) => j.today || j.late || (j.status === "completed" && j.proofs.some((p) => p.askNew)));
  const now = jobs.filter((j) => j.today), next = [...jobs, ...brings].filter((j) => j.status === "confirmed" && !j.today && !j.late).sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
  const gave = brings.some((j) => j.givenAt && new Date(new Date(j.givenAt).getTime() + 5.5 * 3600000).toISOString().slice(0, 10) === String(data.today).slice(0, 10)); // a self drive car handed over today
  const finished = todayShifts.filter((s) => !s.open), late = jobs.filter((j) => j.late);
  const kmToday = Math.round(finished.reduce((sum, s) => sum + s.km, 0) * 10) / 10;

  const finishButton = (job) => (
    <Button size="lg" variant="secondary" className="mt-2.5 w-full" onClick={() => window.confirm(`Is the whole trip with ${job.car.name} finished?`) && act(() => workApi.finishTrip(job._id), "Sent to the customer and the office. Good work!")}><Flag className="size-5" aria-hidden="true" /> The trip is finished</Button>
  );

  return (
    <div className="space-y-4">
      <PageHeader title={`Hello ${driver.name.split(" ")[0]}`} description={dayText(data.today, { weekday: "long", month: "long" })} />

      {(shift || now.length > 0) && <Steps at={shift ? 1 : now.every((j) => finished.some((s) => s.bookingId === j._id)) ? 3 : 0} />}

      {shift && <Running key={shift._id} shift={shift} job={jobs.find((j) => j._id === shift.bookingId && j.status === "confirmed")} offset={data.offset} act={act} onOut={async (km, whole, photo) => show(await workApi.clockOut(km, whole, photo), whole ? "Sent to the customer and the office. Good work!" : "Clocked out. Good work!")} />}

      {bringNow.map((job) => <BringJob key={job._id} job={job} onChange={load} />)}

      {now.map((job) => (
        <JobCard key={job._id} job={job}>
          {job.back ? <CarBack job={job} onSent={show} /> : job.finish && <Agreement finish={job.finish} />}
          {!shift && !job.back && (job.start ? <StartCheck job={job} onSend={async (km, photo) => show(await workApi.sendStartPhoto(job._id, km, photo), "Photo sent")} onStart={() => act(() => workApi.clockIn(job._id), "Clocked in. Drive safe!")} /> : chosen === job._id
            ? <MeterForm label="What does the car meter show? (km)" hint={job.lastKm !== null ? `Last time it showed ${job.lastKm} km.` : "Look at the number in front of the steering wheel."} start={job.lastKm} button="Clock in" icon={Play} onCancel={() => setChosen("")} onSave={async (km, photo) => show(await workApi.clockIn(job._id, km, photo), "Clocked in. Drive safe!")} />
            : <Button size="lg" variant={job.finish ? "secondary" : "accent"} className="mt-5 w-full" onClick={() => setChosen(job._id)}><Play className="size-5" aria-hidden="true" /> {job.lastKm !== null ? "Clock in again" : "Clock in"}</Button>)}
          {!shift && !job.finish && chosen !== job._id && job.started && job.lastKm !== null && finishButton(job)}
          <JobTools job={job} onChange={load} />
        </JobCard>
      ))}

      {!shift && now.length === 0 && bringNow.length === 0 && (
        <Panel title={finished.length || gave ? "All done for today" : "No job today"}>
          <p className="text-base text-stone-900">{finished.length ? "Good work! Your km and salary are saved." : gave ? "Good work! The customer has the car. You can leave." : "You can clock in only on the day of a job."}</p>
        </Panel>
      )}

      {!shift && late.map((job) => (
        <section key={job._id} className="rounded-3xl bg-red-100 p-4 text-stone-900 sm:p-6">
          <p className="text-base">The dates of your job with <b>{job.car.name}</b> are over. {job.back ? "Please bring the car back." : "If you still drive this car, please call the office."}</p>
          {job.back ? <CarBack job={job} onSent={show} /> : job.finish && <Agreement finish={job.finish} />}
          {!job.finish && job.started && job.lastKm !== null && finishButton(job)}
          <JobTools job={job} onChange={load} />
        </section>
      ))}

      <dl className="grid grid-cols-3 gap-2 sm:gap-3">
        {[["Driven today", kmText(kmToday)], ["Earned today", formatRupees(money.todayPaise)], [money.balancePaise < 0 ? "Paid in advance" : "Still to get", formatRupees(Math.abs(money.balancePaise))]].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end rounded-2xl bg-white p-3 sm:p-5"><dt className="text-xs text-stone-600 sm:text-sm">{label}</dt><dd className="font-display text-[clamp(1rem,5vw,1.7rem)] leading-tight whitespace-nowrap text-stone-900 tabular-nums">{value}</dd></div>
        ))}
      </dl>

      {next[0] && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-4 pt-2"><h2 className="text-2xl text-stone-900">Next job</h2><Link to="/driver/jobs" className="inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4">See all jobs</Link></div>
          <JobCard job={next[0]} when={whenText(next[0].startDate, data.today)} />
        </section>
      )}

      {finished.length > 0 && (
        <Panel title="Done today">
          <ul className="divide-y divide-stone-200 text-sm">
            {finished.map((s) => (
              <li key={s._id} className="flex flex-wrap justify-between gap-x-4 py-2.5 text-stone-900"><span><b>{s.car}</b>, {timeText(s.startAt)} to {timeText(s.endAt)}</span><span>{kmText(s.km)}, {hoursText(s.minutes)}</span></li>
            ))}
          </ul>
        </Panel>
      )}

      <a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} className="flex min-h-13 items-center justify-center gap-2 rounded-[10px] border-2 border-stone-900 bg-white px-4 pt-0.5 font-bold text-stone-900 transition-colors hover:bg-stone-900 hover:text-white"><Phone className="size-5" aria-hidden="true" /> Problem? Call the office</a>
    </div>
  );
}
