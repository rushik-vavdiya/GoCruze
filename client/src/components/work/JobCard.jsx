import { useState } from "react";
import { MapPin, Phone, ShieldCheck } from "lucide-react";
import * as agreementApi from "../../api/agreement.api.js";
import TermsDialog from "../agreement/TermsDialog.jsx";
import CarPhoto from "../admin/CarPhoto.jsx";
import NumberPlate from "../admin/NumberPlate.jsx";
import StatusBadge from "../admin/StatusBadge.jsx";
import { Stars } from "./Report.jsx";
import { clockText, datesText, kmText } from "./words.js";

// The rules of this kind of rental, so the driver knows their duties and what the customer pays
function Duties({ kind }) {
  const [terms, setTerms] = useState(null), [open, setOpen] = useState(false);
  const show = () => { setOpen(true); if (!terms) agreementApi.getTerms().then((r) => setTerms(r.terms[kind])).catch(() => setOpen(false)); };
  return (
    <>
      <button type="button" onClick={show} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-stone-900 underline underline-offset-4"><ShieldCheck className="size-5" aria-hidden="true" /> {kind === "self" ? "Customer's damage rules" : "Your duties and damage rules"}</button>
      <TermsDialog open={open} onClose={() => setOpen(false)} terms={terms} />
    </>
  );
}

// One job of the driver: car, days, customer and pickup. `children` go below, for example the clock in form.
export default function JobCard({ job, when, children }) {
  const { car, customer } = job, done = job.status === "completed";
  const button = "flex min-h-12 flex-1 basis-36 items-center justify-center gap-2 rounded-[10px] border-2 border-stone-900 px-2 pt-0.5 text-sm font-bold whitespace-nowrap text-stone-900 transition-colors hover:bg-stone-900 hover:text-white";
  return (
    <article className="rounded-3xl bg-white p-4 sm:p-6">
      <div className="flex items-center gap-4">
        <CarPhoto src={car.photo} className="w-28 sm:w-36" />
        <div className="min-w-0">
          <h2 className="text-xl leading-tight text-stone-900">{car.name}</h2>
          {car.registration && <div className="mt-1.5"><NumberPlate value={car.registration} /></div>}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <p className="text-base font-bold text-stone-900">{datesText(job.startDate, job.endDate)}</p>
        {job.bring && <StatusBadge status="running" label="Bring the car" />}
        {done ? <StatusBadge status="completed" label={job.bring ? "Handed over" : undefined} /> : job.back ? <StatusBadge status="returning" label={job.back.returned ? "The car is back" : "Bring the car back"} /> : job.finish ? <StatusBadge status="pending" label="Waiting for a yes" /> : job.late ? <StatusBadge status="rejected" label="Dates are over" /> : job.started ? <StatusBadge status="running" /> : job.today ? <StatusBadge status="confirmed" label="Today" /> : <StatusBadge status="pending" label={when || "Coming"} />}
      </div>
      <dl className="mt-2 space-y-1 text-sm text-stone-900">
        <div><dt className="inline text-stone-600">Customer: </dt><dd className="inline font-bold">{customer.name}</dd></div>
        <div><dt className="inline text-stone-600">{job.bring ? "Bring it to: " : "Pickup: "}</dt><dd className="inline font-bold">{[clockText(job.pickupTime), job.pickupAddress].filter(Boolean).join(", ")}</dd></div>
        {car.location && <div><dt className="inline text-stone-600">The car is at: </dt><dd className="inline font-bold">{car.location}</dd></div>}
        {job.note && <div><dt className="inline text-stone-600">Note: </dt><dd className="inline break-words">{job.note}</dd></div>}
        {(done || job.km > 0) && !job.bring && <div><dt className="inline text-stone-600">You drove: </dt><dd className="inline font-bold">{kmText(job.km)}</dd></div>}
      </dl>
      {done && !job.bring && <div className="mt-2"><Stars value={job.stars} /></div>}
      {!done && (customer.phone || job.pickupAddress) && (
        <div className="mt-4 flex flex-wrap gap-2.5">
          {customer.phone && <a className={button} href={`tel:${customer.phone}`}><Phone className="size-5" aria-hidden="true" /> Call customer</a>}
          {job.pickupAddress && <a className={button} href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(job.pickupAddress)}`} target="_blank" rel="noreferrer"><MapPin className="size-5" aria-hidden="true" /> Show the way</a>}
        </div>
      )}
      {!done && <Duties kind={job.bring ? "self" : "driver"} />}
      {children}
    </article>
  );
}
