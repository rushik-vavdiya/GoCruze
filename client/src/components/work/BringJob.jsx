import { useState } from "react";
import { Camera, Check } from "lucide-react";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import Button from "../ui/Button.jsx";
import JobCard from "./JobCard.jsx";
import JobTools from "./JobTools.jsx";
import MeterForm from "./MeterForm.jsx";
import { kmText } from "./words.js";

// Self drive: this driver only brings the car to the customer, hands it over with a meter photo, and leaves
export default function BringJob({ job, when, onChange }) {
  const [open, setOpen] = useState(false), done = job.status === "completed", steps = [
    `Bring the car to ${job.customer.name}. Press “I am on my way” below, so they see where you are.`,
    "Look at the car together.",
    "Send a photo of the car meter with the number. No phone or no internet? The customer can do it in My trips.",
    "Give the key. Then you can leave.",
  ];
  return (
    <JobCard job={job} when={when}>
      {done ? job.givenAt && <p className="mt-4 rounded-2xl bg-emerald-100 p-4 text-sm font-bold text-stone-900">The customer has the car. Meter at the start: {kmText(job.startKm)}.</p>
        : (
          <div className="mt-5 rounded-2xl bg-amber-100 p-4 text-stone-900">
            <h3 className="text-lg">You bring this car, the customer drives</h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm">{steps.map((text) => <li key={text}>{text}</li>)}</ol>
            {job.today && (open
              ? <MeterForm label="What does the car meter show? (km)" hint="Look at the number in front of the steering wheel, together with the customer." button="Car is handed over" icon={Check} onCancel={() => setOpen(false)} onSave={async (km, photo) => { await bookingApi.handOver(job._id, km, photo); toast.success("Done. You can leave now."); setOpen(false); await onChange(); }} />
              : <Button size="lg" variant="accent" className="mt-4 w-full" onClick={() => setOpen(true)}><Camera className="size-5" aria-hidden="true" /> Hand over the car</Button>)}
          </div>
        )}
      <JobTools job={job} onChange={onChange} />
    </JobCard>
  );
}
