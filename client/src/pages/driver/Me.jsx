import { useCallback } from "react";
import { Link } from "react-router-dom";
import * as workApi from "../../api/work.api.js";
import { DetailHeader, Facts, Panel, showDate } from "../../components/admin/Detail.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import { Ratings } from "../../components/work/Report.jsx";
import { payText } from "../../components/work/words.js";
import { ErrorState } from "../../components/ui/EmptyState.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import PushSwitch from "../../notifications/PushSwitch.jsx";
import useDriverData from "./useDriverData.js";

const words = { active: "Available", unavailable: "Not available", retired: "Retired" };

// The driver's own details and the stars from customers
export default function Me() {
  const { data, error, load } = useDriverData(useCallback(() => workApi.getMyReport(), []));
  if (!data && error) return <ErrorState title="Could not load your details" text={error} onRetry={load} />;
  if (!data) return <Skeleton className="h-96 w-full rounded-3xl" />;
  const d = data.driver;
  return (
    <div className="space-y-4">
      <DetailHeader title={d.name} text="Driver"><StatusBadge status={d.status} label={words[d.status]} /></DetailHeader>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="My details">
          <Facts items={[["Phone", d.phone], ["Works from", d.location], ["Experience", `${d.experienceYears} ${d.experienceYears === 1 ? "year" : "years"}`], ["Licence number", d.licenceNumber], ["Licence valid until", showDate(d.licenceExpiry)], ["Pay", payText(d)]]} />
          <p className="mt-4 text-sm text-stone-600">Something wrong? <Link to="/messages" className="font-bold text-stone-900 underline underline-offset-4">Write to the office</Link></p>
          <div className="mt-5 border-t border-stone-200 pt-4 empty:hidden"><PushSwitch /></div>
        </Panel>
        <Ratings rating={data.rating} />
      </div>
      <p className="flex flex-wrap gap-x-6 text-sm font-bold"><Link to="/profile" className="inline-flex min-h-11 items-center underline underline-offset-4">Photo, phone and password</Link><Link to="/" className="inline-flex min-h-11 items-center underline underline-offset-4">Open the website</Link></p>
    </div>
  );
}
