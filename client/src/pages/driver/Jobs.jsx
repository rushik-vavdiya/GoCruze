import { useState } from "react";
import { CalendarDays } from "lucide-react";
import * as workApi from "../../api/work.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import JobCard from "../../components/work/JobCard.jsx";
import BringJob from "../../components/work/BringJob.jsx";
import JobTools from "../../components/work/JobTools.jsx";
import EmptyState, { ErrorState } from "../../components/ui/EmptyState.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import { whenText } from "../../components/work/words.js";
import useDriverData from "./useDriverData.js";

// All jobs of the driver: the open ones, and the finished ones with km and stars
export default function Jobs() {
  const { data, error, load } = useDriverData(workApi.getMyDay);
  const [tab, setTab] = useState("open");
  if (!data && error) return <ErrorState title="Could not load your jobs" text={error} onRetry={load} />;

  const all = [...(data?.jobs || []), ...(data?.brings || [])].sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
  const open = all.filter((j) => j.status === "confirmed"), done = all.filter((j) => j.status === "completed").reverse();
  const shown = tab === "open" ? open : done;
  return (
    <div className="space-y-4">
      <PageHeader title="My jobs" description="You get a notification when the office gives you a new job." />
      <Tabs label="Jobs" value={tab} onChange={setTab} tabs={[{ value: "open", label: "Today and coming", count: data ? open.length : undefined }, { value: "done", label: "Finished", count: data ? done.length : undefined }]} />
      {!data ? <Skeleton className="h-72 w-full rounded-3xl" /> : shown.length === 0
        ? <EmptyState icon={CalendarDays} title={tab === "open" ? "No jobs now" : "No finished jobs"} text={tab === "open" ? "New jobs from the office will show here." : "Jobs you have finished will show here."} />
        : <div className="grid items-start gap-4 md:grid-cols-2">{shown.map((job) => job.bring ? <BringJob key={job._id} job={job} when={whenText(job.startDate, data.today)} onChange={load} /> : <JobCard key={job._id} job={job} when={whenText(job.startDate, data.today)}>{job.status === "completed" && <JobTools job={job} onChange={load} />}</JobCard>)}</div>}
    </div>
  );
}
